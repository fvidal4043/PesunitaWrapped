from django.core.management.base import BaseCommand

from wrapped.models import Slide, SlideItem, WrappedConfig


class Command(BaseCommand):
    help = 'Crea datos de ejemplo para probar el Wrapped de Navidad inmediatamente.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Borra las secciones existentes antes de crear las de ejemplo.',
        )

    def handle(self, *args, **options):
        if options['reset']:
            Slide.objects.all().delete()
            WrappedConfig.objects.all().delete()

        if not WrappedConfig.objects.exists():
            WrappedConfig.objects.create(
                title='Nuestro 2026 Wrapped',
                recipient_name='Mi Amor',
                sender_name='Tu Novio',
                year_label='2026',
                access_code='',
                access_hint='Nuestro aniversario (DDMM)',
                is_active=True,
            )

        if Slide.objects.exists():
            self.stdout.write(self.style.WARNING('Ya existen slides. Usa --reset si quieres recrear los de ejemplo.'))
            return

        Slide.objects.create(
            order=1,
            slide_type=Slide.TYPE_COVER,
            theme=Slide.THEME_SUNSET,
            kicker='EDICIÓN ESPECIAL DE NAVIDAD',
            title='Tu 2026 Conmigo ✨',
            subtitle='Un pequeño viaje por nuestros mejores momentos, risas y recuerdos del año.',
        )

        Slide.objects.create(
            order=2,
            slide_type=Slide.TYPE_STAT,
            theme=Slide.THEME_SPOTIFY,
            kicker='CAPÍTULO 01 • EL TIEMPO',
            title='Días increíbles juntos',
            highlight_number='365',
            highlight_unit='días coleccionando historias',
            subtitle='Y cada uno valió totalmente la pena.',
        )

        chart_bar = Slide.objects.create(
            order=3,
            slide_type=Slide.TYPE_CHART_BAR,
            theme=Slide.THEME_BERRY,
            kicker='CAPÍTULO 02 • NUESTRAS SALIDAS',
            title='¿Qué hicimos más este año?',
            subtitle='Nuestro resumen oficial de citas y planes favoritos.',
        )
        SlideItem.objects.bulk_create([
            SlideItem(slide=chart_bar, order=1, emoji='☕', label='Cafecitos', value=42, display_value='42 veces', color='#F59E0B'),
            SlideItem(slide=chart_bar, order=2, emoji='🎬', label='Cine / Pelis', value=28, display_value='28 veces', color='#EC4899'),
            SlideItem(slide=chart_bar, order=3, emoji='🍔', label='Comida rica', value=54, display_value='54 veces', color='#1DB954'),
            SlideItem(slide=chart_bar, order=4, emoji='🚗', label='Paseos', value=19, display_value='19 veces', color='#38BDF8'),
        ])

        chart_donut = Slide.objects.create(
            order=4,
            slide_type=Slide.TYPE_CHART_DONUT,
            theme=Slide.THEME_OCEAN,
            kicker='CAPÍTULO 03 • NUESTRO MOOD',
            title='Así se sintió el 2026',
            subtitle='Distribución científica de nuestros días juntos.',
        )
        SlideItem.objects.bulk_create([
            SlideItem(slide=chart_donut, order=1, emoji='😂', label='Risas sin parar', value=45, display_value='45%', color='#1DB954'),
            SlideItem(slide=chart_donut, order=2, emoji='🥰', label='Regaloneo', value=35, display_value='35%', color='#FF4B6E'),
            SlideItem(slide=chart_donut, order=3, emoji='✈️', label='Aventuras', value=20, display_value='20%', color='#38BDF8'),
        ])

        Slide.objects.create(
            order=5,
            slide_type=Slide.TYPE_PHOTO,
            theme=Slide.THEME_MIDNIGHT,
            kicker='CAPÍTULO 04 • FOTO DEL AÑO',
            title='Un recuerdo inolvidable',
            subtitle='Aquí puedes subir nuestra foto favorita desde /admin 📸',
        )

        top_slide = Slide.objects.create(
            order=6,
            slide_type=Slide.TYPE_TOP_LIST,
            theme=Slide.THEME_SPOTIFY,
            kicker='CAPÍTULO 05 • TOP 4',
            title='Nuestros Top Momentos',
            subtitle='Los que siempre vamos a recordar con una sonrisa.',
        )
        SlideItem.objects.bulk_create([
            SlideItem(slide=top_slide, order=1, emoji='🎄', label='Nuestra Navidad juntos', display_value='Insuperable'),
            SlideItem(slide=top_slide, order=2, emoji='🌅', label='Ese atardecer especial', display_value='10/10'),
            SlideItem(slide=top_slide, order=3, emoji='🎵', label='Nuestra canción del año', display_value='En repeat'),
            SlideItem(slide=top_slide, order=4, emoji='🍕', label='Noches de pizza y risas', display_value='Clásico'),
        ])

        Slide.objects.create(
            order=7,
            slide_type=Slide.TYPE_LETTER,
            theme=Slide.THEME_CHRISTMAS,
            kicker='FELIZ NAVIDAD 🎄',
            title='Para ti, con todo mi amor',
            subtitle='Gracias por hacer de este 2026 el mejor año.',
            body_text=(
                'Quise hacerte este pequeño Wrapped para recordarte cuánto valoro cada momento contigo.\n\n'
                'Gracias por tu paciencia, tus risas, tus abrazos y por ser mi persona favorita. '
                'Vamos por un 2027 lleno de nuevas aventuras juntos.'
            ),
        )

        self.stdout.write(self.style.SUCCESS('¡Datos de ejemplo creados! Entra a http://127.0.0.1:8000/ y http://127.0.0.1:8000/admin/'))
