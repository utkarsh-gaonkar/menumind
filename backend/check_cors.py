import requests
r = requests.options(
    'http://127.0.0.1:8000/api/ocr/scan',
    headers={
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
    },
    timeout=10,
)
print(r.status_code)
print(r.headers.get('access-control-allow-origin'))
print(r.headers.get('access-control-allow-credentials'))
print(r.headers.get('access-control-allow-methods'))
