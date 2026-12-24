from django.contrib import admin

from .models import Slide, SlideItem, WrappedConfig


class SlideItemInline(admin.TabularInline):
    model = SlideItem
    extra = 3
    fields = ('order', 'emoji', 'label', 'value', 'display_value', 'color', 'static_image')


@admin.register(WrappedConfig)
class WrappedConfigAdmin(admin.ModelAdmin):
    list_display = ('title', 'recipient_name', 'year_label', 'is_active')
    fieldsets = (
        ('Identidad del regalo', {
            'fields': ('title', 'recipient_name', 'sender_name', 'year_label', 'is_active'),
        }),
        ('Música y privacidad', {
            'fields': ('background_music', 'unlock_at', 'access_code', 'access_hint'),
        }),
    )


@admin.register(Slide)
class SlideAdmin(admin.ModelAdmin):
    list_display = ('order', 'title', 'slide_type', 'theme', 'is_published')
    list_display_links = ('title',)
    list_editable = ('order', 'is_published')
    list_filter = ('slide_type', 'theme', 'is_published')
    search_fields = ('title', 'subtitle', 'kicker')
    inlines = [SlideItemInline]
    fieldsets = (
        ('Orden y estilo', {
            'fields': ('order', 'slide_type', 'theme', 'is_published'),
        }),
        ('Textos principales', {
            'fields': ('kicker', 'title', 'subtitle'),
        }),
        ('Dato / Contador (para tipo "Dato / Contador gigante")', {
            'fields': ('highlight_number', 'highlight_unit'),
            'classes': ('collapse',),
        }),
        ('Multimedia (para Foto, Video o Música)', {
            'fields': ('image', 'static_image', 'video', 'audio', 'static_audio', 'audio_start_seconds', 'audio_volume'),
        }),
        ('Carta o texto largo', {
            'fields': ('body_text',),
            'classes': ('collapse',),
        }),
    )


admin.site.site_header = 'Pesuña Wrapped - Panel de Regalo'
admin.site.site_title = 'Pesuña Wrapped Admin'
admin.site.index_title = 'Edita las secciones, fotos, videos y gráficos'
