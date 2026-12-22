# Guía rápida para subir Pesuña Wrapped a PythonAnywhere

## 1. Subir el proyecto
En la consola Bash de PythonAnywhere:
```bash
git clone <tu-repositorio> PesunaWrapped
cd PesunaWrapped
mkvirtualenv wrapped-env --python=/usr/bin/python3.11
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py createsuperuser
```
*(Si quieres cargar primero las secciones de ejemplo, ejecuta `python manage.py seed_wrapped`.)*

## 2. Configurar la Web App en PythonAnywhere
1. Ve a la pestaña **Web** → **Add a new web app** → **Manual configuration** → **Python 3.11**.
2. En **Virtualenv**, pon la ruta de tu entorno: `/home/<tu_usuario>/.virtualenvs/wrapped-env`.
3. Edita el archivo **WSGI configuration file** y deja algo como:
```python
import os
import sys

path = '/home/<tu_usuario>/PesunaWrapped'
if path not in sys.path:
    sys.path.append(path)

os.environ['DJANGO_SETTINGS_MODULE'] = 'pesuna_wrapped.settings'
os.environ['DJANGO_DEBUG'] = 'False'
os.environ['DJANGO_ALLOWED_HOSTS'] = '<tu_usuario>.pythonanywhere.com'
os.environ['DJANGO_SECRET_KEY'] = 'cambia-esto-por-una-clave-larga-y-segura'

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```

## 3. Mapear Static y Media (¡Muy importante!)
En la misma pestaña **Web**, baja a la sección **Static files** y agrega estas dos filas:

| URL | Directory |
| --- | --- |
| `/static/` | `/home/<tu_usuario>/PesunaWrapped/staticfiles` |
| `/media/` | `/home/<tu_usuario>/PesunaWrapped/media` |

Luego haz clic en el botón verde **Reload `<tu_usuario>.pythonanywhere.com`**.

## 4. Subir tus fotos, videos y textos
1. Entra a `https://<tu_usuario>.pythonanywhere.com/admin/` con tu superusuario.
2. En **Configuración del Wrapped**, personaliza el título, nombre de tu novia, música de fondo (opcional) y clave secreta (opcional).
3. En **Secciones (Slides)**, edita los textos, sube fotos/videos y ajusta los gráficos.

> **Tip para videos en el teléfono y PythonAnywhere:**
> La cuenta gratuita de PythonAnywhere tiene ~512 MB de espacio. Convierte/comprime tus videos a **MP4 (H.264, 720p)** antes de subirlos para que pesen pocos MB y carguen instantáneamente en datos móviles.
