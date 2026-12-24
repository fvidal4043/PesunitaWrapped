from django.db import models
from django.templatetags.static import static


class WrappedConfig(models.Model):
    """Configuración general de la experiencia Wrapped."""

    title = models.CharField(
        'Título principal',
        max_length=120,
        default='Nuestro 2026 Wrapped',
    )
    recipient_name = models.CharField(
        'Nombre de tu novia',
        max_length=80,
        default='Mi Amor',
    )
    sender_name = models.CharField(
        'Tu nombre',
        max_length=80,
        blank=True,
        default='',
    )
    year_label = models.CharField(
        'Año',
        max_length=20,
        default='2026',
    )
    access_code = models.CharField(
        'Clave secreta (opcional)',
        max_length=40,
        blank=True,
        help_text='Si pones una clave (ej. fecha especial), se pedirá antes de abrir el regalo. Déjalo vacío para acceso directo.',
    )
    access_hint = models.CharField(
        'Pista de la clave',
        max_length=120,
        blank=True,
        help_text='Ej: Nuestra fecha especial (DDMM)',
    )
    background_music = models.FileField(
        'Música de fondo (MP3 opcional)',
        upload_to='audio/',
        blank=True,
        null=True,
        help_text='Se reproducirá suavemente al iniciar (se pausa automáticamente cuando hay un video con sonido).',
    )
    unlock_at = models.DateTimeField(
        'Fecha y hora de desbloqueo (opcional)',
        blank=True,
        null=True,
        help_text='Ej: 2026-12-24 23:59. Hasta esa hora se mostrará un temporizador en el regalo.',
    )
    is_active = models.BooleanField('Activo', default=True)

    class Meta:
        verbose_name = 'Configuración del Wrapped'
        verbose_name_plural = 'Configuración del Wrapped'

    def __str__(self) -> str:
        return f'{self.title} ({self.recipient_name})'


class Slide(models.Model):
    """Cada pantalla o sección vertical del Wrapped."""

    TYPE_COVER = 'cover'
    TYPE_STAT = 'stat'
    TYPE_CHART_BAR = 'chart_bar'
    TYPE_CHART_DONUT = 'chart_donut'
    TYPE_PHOTO = 'photo'
    TYPE_GALLERY = 'gallery'
    TYPE_CAROUSEL = 'carousel'
    TYPE_SOULMATE = 'soulmate'
    TYPE_MOSAIC = 'mosaic'
    TYPE_BAKERY = 'bakery'
    TYPE_NACHITO = 'nachito'
    TYPE_CINEMA = 'cinema'
    TYPE_SCRATCH_LETTER = 'scratch_letter'
    TYPE_VIDEO = 'video'
    TYPE_TOP_LIST = 'top_list'
    TYPE_LETTER = 'letter'

    SLIDE_TYPES = [
        (TYPE_COVER, 'Portada de inicio'),
        (TYPE_STAT, 'Dato / Contador gigante'),
        (TYPE_CHART_BAR, 'Gráfico de barras'),
        (TYPE_CHART_DONUT, 'Gráfico circular (dona)'),
        (TYPE_PHOTO, 'Foto destacada'),
        (TYPE_GALLERY, 'Galería de fotos animada'),
        (TYPE_CAROUSEL, 'Carrusel giratorio de fotos'),
        (TYPE_SOULMATE, 'Tu Alma Gemela (Match)'),
        (TYPE_MOSAIC, 'Mosaico de fotos interactivo'),
        (TYPE_BAKERY, 'Abanico de fotos con guiño'),
        (TYPE_NACHITO, 'Minijuego Nachito (Pou)'),
        (TYPE_CINEMA, 'Top 3 Videos (Cinta de Cine)'),
        (TYPE_SCRATCH_LETTER, 'Carta Rasca y Gana'),
        (TYPE_VIDEO, 'Video / Momento'),
        (TYPE_TOP_LIST, 'Top Ranking (Lista)'),
        (TYPE_LETTER, 'Carta / Mensaje final'),
    ]

    THEME_WRAP_AURORA = 'wrapped_aurora'
    THEME_WRAP_OP = 'wrapped_op_art'
    THEME_WRAP_CREAM = 'wrapped_cream_pop'
    THEME_WRAP_ICE = 'wrapped_ice_lime'
    THEME_WRAP_SOULMATE = 'wrapped_soulmate'
    THEME_WRAP_NACHITO = 'wrapped_nachito'
    THEME_WRAP_BAKERY = 'wrapped_bakery'
    THEME_WRAP_CINEMA = 'wrapped_cinema'
    THEME_WRAP_LETTER = 'wrapped_letter'
    THEME_SPOTIFY = 'spotify_neon'
    THEME_SUNSET = 'sunset_love'
    THEME_MIDNIGHT = 'midnight_gold'
    THEME_CHRISTMAS = 'christmas_warm'
    THEME_BERRY = 'berry_pop'
    THEME_OCEAN = 'ocean_mint'

    THEME_CHOICES = [
        (THEME_WRAP_AURORA, 'Wrapped 2026 Aurora (Negro y Neón Holográfico)'),
        (THEME_WRAP_OP, 'Wrapped 2026 Op-Art (Carbón, Lavanda y Lima)'),
        (THEME_WRAP_CREAM, 'Wrapped 2026 Editorial (Crema, Negro y Coral)'),
        (THEME_WRAP_ICE, 'Wrapped 2026 Hielo y Lima (Azul Cielo y Lima)'),
        (THEME_WRAP_SOULMATE, 'Wrapped 2026 Alma Gemela (Negro, Rosa y Lima)'),
        (THEME_WRAP_NACHITO, 'Wrapped 2026 Nachito (Crema Cálido y Pastel)'),
        (THEME_WRAP_BAKERY, 'Wrapped 2026 Repostería (Cacao, Rosa y Crema)'),
        (THEME_WRAP_CINEMA, 'Wrapped 2026 Cine (Negro, Ámbar y Lima)'),
        (THEME_WRAP_LETTER, 'Wrapped 2026 Carta Final (Noche, Oro y Rosa)'),
        (THEME_SUNSET, 'Atardecer Romántico (Coral y Morado)'),
        (THEME_SPOTIFY, 'Spotify Neón (Verde y Negro)'),
        (THEME_CHRISTMAS, 'Navidad Cálida (Rojo y Pino)'),
        (THEME_BERRY, 'Pop Vibrante (Fucsia e Índigo)'),
        (THEME_MIDNIGHT, 'Noche Dorada (Azul Oscuro y Oro)'),
        (THEME_OCEAN, 'Océano Menta (Turquesa y Azul)'),
    ]

    order = models.PositiveIntegerField('Orden', default=1)
    slide_type = models.CharField('Tipo de sección', max_length=20, choices=SLIDE_TYPES, default=TYPE_STAT)
    theme = models.CharField('Paleta de color', max_length=20, choices=THEME_CHOICES, default=THEME_SUNSET)
    kicker = models.CharField(
        'Etiqueta superior',
        max_length=60,
        blank=True,
        help_text='Texto corto arriba del título (ej: "CAPÍTULO 01" o "NUESTRO AÑO")',
    )
    title = models.CharField('Título', max_length=200, blank=True)
    subtitle = models.TextField('Subtítulo', blank=True)
    highlight_number = models.CharField(
        'Número destacado',
        max_length=40,
        blank=True,
        help_text='Solo para "Dato / Contador": ej. 365, 1420, 100%',
    )
    highlight_unit = models.CharField(
        'Unidad / descripción del número',
        max_length=100,
        blank=True,
        help_text='Ej: días compartidos juntos',
    )
    image = models.ImageField('Foto', upload_to='slides/images/', blank=True, null=True)
    static_image = models.CharField(
        'Imagen en static/ (opcional)',
        max_length=200,
        blank=True,
        help_text='Ej: images/foto1.jpg (si la pusiste en static/images/)',
    )
    video = models.FileField(
        'Video (MP4)',
        upload_to='slides/videos/',
        blank=True,
        null=True,
        help_text='Usa MP4 (H.264) liviano para que cargue rápido en el teléfono.',
    )
    audio = models.FileField(
        'Música de la sección (MP3 opcional)',
        upload_to='slides/audio/',
        blank=True,
        null=True,
        help_text='Si subes un MP3 aquí, sonará específicamente al entrar a esta sección.',
    )
    static_audio = models.CharField(
        'Canción en static/ (opcional)',
        max_length=200,
        blank=True,
        help_text='Ej: audio/cancion1.mp3 (si la pusiste en static/audio/)',
    )
    audio_start_seconds = models.FloatField(
        'Segundo inicial de la canción',
        default=0,
        help_text='Ej: 3 para empezar la canción desde el segundo 3.',
    )
    audio_volume = models.FloatField(
        'Volumen de la canción (0.1 a 1.0)',
        default=0.5,
        help_text='Ej: 0.22 para volumen moderado de fondo.',
    )
    body_text = models.TextField(
        'Texto largo / Carta',
        blank=True,
        help_text='Ideal para la carta final o una historia más larga.',
    )
    is_published = models.BooleanField('Publicado', default=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Sección (Slide)'
        verbose_name_plural = 'Secciones (Slides)'

    def get_image_url(self) -> str:
        if self.image:
            return self.image.url
        if self.static_image:
            return static(self.static_image.lstrip('/'))
        return ''

    def get_audio_url(self) -> str:
        if self.audio:
            return self.audio.url
        if self.static_audio:
            return static(self.static_audio.lstrip('/'))
        return ''

    def __str__(self) -> str:
        return f'#{self.order} [{self.get_slide_type_display()}] {self.title}'


class SlideItem(models.Model):
    """Elementos para gráficos (barras/dona) o listas Top Ranking."""

    slide = models.ForeignKey(Slide, on_delete=models.CASCADE, related_name='items')
    order = models.PositiveIntegerField('Orden', default=1)
    emoji = models.CharField('Emoji', max_length=16, blank=True)
    label = models.CharField('Etiqueta / Nombre', max_length=120)
    value = models.FloatField('Valor numérico', default=0, help_text='Usado para calcular barras o porcentajes en gráficos.')
    display_value = models.CharField(
        'Valor mostrado (opcional)',
        max_length=50,
        blank=True,
        help_text='Si quieres mostrar texto personalizado en vez del número (ej: "42 veces").',
    )
    color = models.CharField(
        'Color Hex (opcional)',
        max_length=20,
        blank=True,
        help_text='Ej: #1DB954 o #FF4B6E',
    )
    static_image = models.CharField(
        'Imagen en static/ (opcional)',
        max_length=200,
        blank=True,
        help_text='Ej: images/slide2-1.jpeg',
    )

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Elemento de gráfico / lista'
        verbose_name_plural = 'Elementos de gráfico / lista'

    def get_image_url(self) -> str:
        if self.static_image:
            return static(self.static_image.lstrip('/'))
        return ''

    def __str__(self) -> str:
        return f'{self.label} ({self.value})'
