"""Homologação explícita do domínio com dados inteiramente fictícios.

Estado e senha aleatória ficam somente em qa/test-runtime, ignorado pelo Git.
Executar prepare uma vez; full usa test-token.txt criado na administração.
"""
import base64
import datetime as dt
import json
from pathlib import Path
import secrets
import sys
import urllib.error
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parents[1]
mode = sys.argv[1]
sys.argv = [sys.argv[0]]
sys.path.insert(0, str(ROOT / 'tests/sistema'))
from api_integration import Client, day

origin = 'https://vortexisclinic.com.br'
folder = ROOT / 'qa/test-runtime/production-20261117'
folder.mkdir(parents=True, exist_ok=True)
state_file = folder / 'state.json'
checks = []

def check(label, condition):
    if not condition:
        raise AssertionError(label)
    checks.append(label)
    print('OK:', label, flush=True)

if mode == 'prepare':
    for path in ['/', '/sistema/', '/admin/']:
        with urllib.request.urlopen(origin + path, timeout=30) as response:
            check('HTTPS ' + path, response.status == 200 and response.url.startswith('https://'))
    for path in ['/config/clinic.php', '/server/app/Core.php', '/scripts/finish-install.php', '/var/deployment/owner-invite.json']:
        try:
            response = urllib.request.urlopen(origin + path, timeout=30)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            check('Arquivo privado protegido: ' + path, response.status in (403, 404))
    a = Client(origin)
    check('API sem sessão bloqueada', a.request('patients')[0] == 401)
    if state_file.exists():
        raise RuntimeError('Estado já existe; não duplicar homologação.')
    suffix = secrets.token_hex(4)
    state = {'password': secrets.token_urlsafe(24), 'email_a': f'qa-clinic-{suffix}-a@example.test', 'email_b': f'qa-clinic-{suffix}-b@example.test'}
    state_file.write_text(json.dumps(state), encoding='utf-8')
    a.ok('auth/register', {'name': 'Homologação fictícia A', 'workspace': 'HOMOLOGAÇÃO FICTÍCIA - 17/11/2026 A', 'email': state['email_a'], 'password': state['password']})
    state['user_a'] = a.ok('auth/me')['id']
    state['tenant_a'] = a.ok('auth/me')['tenant']['id']
    check('Conta sem token bloqueada', a.request('patients')[0] == 402)
    check('Checkout desativado', a.ok('billing/status')['checkout_available'] is False)
    b = Client(origin)
    b.ok('auth/register', {'name': 'Homologação fictícia B', 'workspace': 'HOMOLOGAÇÃO FICTÍCIA - 17/11/2026 B', 'email': state['email_b'], 'password': state['password']})
    state['user_b'] = b.ok('auth/me')['id']
    state['tenant_b'] = b.ok('auth/me')['tenant']['id']
    state_file.write_text(json.dumps(state), encoding='utf-8')
    a.ok('auth/logout', {})
    b.ok('auth/logout', {})
    check('Cadastro e logout das contas fictícias', True)
else:
    state = json.loads(state_file.read_text(encoding='utf-8'))
    token = (folder / 'test-token.txt').read_text().strip()
    a, b = Client(origin), Client(origin)
    a.ok('auth/login', {'email': state['email_a'], 'password': state['password']})
    b.ok('auth/login', {'email': state['email_b'], 'password': state['password']})
    a.ok('billing/redeem', {'token': token})
    status = a.ok('billing/status')
    check('Token libera acesso vitalício sem cobrança', status['access']['active'] and status['access']['duration'] == 'lifetime' and status['access']['until'] is None and not status['checkout_available'])
    check('Token de uso único rejeita outra conta', b.request('billing/redeem', {'token': token})[0] == 422)
    patient = a.ok('patients', {'name': 'PACIENTE FICTÍCIO - HOMOLOGAÇÃO', 'start_date': day(-30), 'modality': 'online', 'session_price_cents': 15000, 'status': 'active', 'administrative_notes': 'Teste técnico; nenhum dado real.'})['id']
    check('Cadastro de paciente persistido', a.ok(f'patients/{patient}')['patient']['id'] == patient)
    appointment = a.ok('appointments', {'patient_id': patient, 'start_local': day(-1) + 'T09:00', 'duration_minutes': 50, 'modality': 'online', 'create_invoice': False})['ids'][0]
    a.ok(f'appointments/{appointment}/status', {'version': 1, 'status': 'completed', 'reason': 'Atendimento fictício de homologação'})
    check('Agendamento e atendimento concluído', a.ok(f'appointments/{appointment}')['appointment']['status'] == 'completed')
    content = {'evolution': 'Registro fictício para validar gravação cifrada.', 'objectives': 'Teste técnico de entrega'}
    record = a.ok('records', {'kind': 'clinical', 'appointment_id': appointment, 'content': content, 'finalize': True})['id']
    check('Prontuário finalizado e reaberto', bool(a.ok(f'records/{record}', query={'kind': 'clinical'})['record']))
    invoice = a.ok('finance/invoices', {'patient_id': patient, 'description': 'Cobrança interna fictícia', 'amount_cents': 15000, 'discount_cents': 0, 'due_date': day()})['id']
    a.ok('finance/payments', {'patient_id': patient, 'invoice_id': invoice, 'amount_cents': 15000, 'method': 'pix', 'paid_date': day(), 'idempotency_key': str(uuid.uuid4())})
    check('Financeiro interno registra recebimento', a.ok('finance', query={'patient_id': patient})['summary']['received_cents'] == 15000)
    a.ok('auth/reauth', {'password': state['password']})
    for fmt in ['csv', 'pdf']:
        code, data = a.request('reports/export', query={'format': fmt, 'type': 'finance', 'from': day(-30), 'to': day()})
        check('Relatório ' + fmt.upper(), code == 200 and data.startswith(b'%PDF' if fmt == 'pdf' else b'\xef\xbb\xbf'))
        (folder / ('relatorio-ficticio.' + fmt)).write_bytes(data)
    code, data = a.request(f'records/{record}/export', query={'kind': 'clinical', 'purpose': 'continuidade'})
    check('Exportação clínica em PDF', code == 200 and data.startswith(b'%PDF'))
    boundary = 'vc-prod-' + uuid.uuid4().hex
    png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2H0sAAAAASUVORK5CYII=')
    parts = [f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in {'patient_id': patient, 'title': 'Documento fictício de homologação', 'visibility': 'clinical'}.items()]
    parts += [f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="teste.png"\r\nContent-Type: image/png\r\n\r\n'.encode(), png, f'\r\n--{boundary}--\r\n'.encode()]
    code, data = a.request('documents', raw=b''.join(parts), headers={'Content-Type': 'multipart/form-data; boundary=' + boundary})
    check('Upload de documento', code == 200)
    doc = data['data']['id']
    check('Download preserva documento', a.request(f'documents/{doc}/download', query={'purpose': 'continuidade'}) == (200, png))
    check('Outra conta não acessa paciente', b.request(f'patients/{patient}')[0] in (402, 404))
    a.ok('auth/logout', {})
    a = Client(origin)
    a.ok('auth/login', {'email': state['email_a'], 'password': state['password']})
    check('Dados persistem após novo login', a.ok(f'patients/{patient}')['patient']['id'] == patient)
    check('Acesso vitalício persiste após novo login', a.ok('billing/status')['access']['duration'] == 'lifetime')
    a.ok('auth/logout', {})
    b.ok('auth/logout', {})
    state.update(patient=patient, appointment=appointment, record=record, document=doc)
    state_file.write_text(json.dumps(state), encoding='utf-8')
(folder / (mode + '-result.json')).write_text(json.dumps({'utc': dt.datetime.now(dt.timezone.utc).isoformat(), 'passed': checks}, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'{len(checks)} verificações aprovadas.')
