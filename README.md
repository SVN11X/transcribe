[Read this page in English](README.en.md)

# transcribe

Una página web que convierte un video en texto e imágenes, para que una inteligencia artificial lo entienda.

**[Abrir la página](https://svn11x.github.io/transcribe/)**

![La página con el título Prepara un video para que una IA lo entienda y el recuadro para elegir el video.](docs/images/capture-page.es.svg)

## La idea en un minuto

Tienes la grabación de una reunión o de una clase. Quieres que una inteligencia artificial la resuma, pero no puedes darle el video.

1. **🎬 Elige.** Arrastras el video a la página. El video no se sube a ningún lado.
2. **🎧 Transcribe.** La página pasa a texto lo que se dice.
3. **🖼️ Captura.** Guarda imágenes de la pantalla cuando cambia, por ejemplo al pasar de diapositiva.
4. **📦 Descarga.** Recibes un ZIP con el texto y las imágenes para subirlo a la inteligencia artificial.

## Palabras que vas a encontrar

| Palabra | Qué significa |
| --- | --- |
| Transcripción | El texto de lo que se dice. |
| ZIP | Un archivo que junta varios archivos en uno. |
| Modelo de voz | El programa que escucha el audio y escribe las palabras. |
| Servidor | Un computador de otro lugar que hace un trabajo por ti. |
| Clave | Una contraseña para usar el servidor. |

## Inicio rápido

No hay nada que instalar. [Abre la página](https://svn11x.github.io/transcribe/) y elige un video, de preferencia mp4 o webm. Elige cómo sacar el texto. Luego pulsa **Generar documento** y **Descargar ZIP**.

![Tres opciones para el texto: en el servidor con clave, en tu navegador con un modelo de voz, o pegar el tuyo.](docs/images/text-options.es.svg)

La opción del servidor pide una clave que entrega el dueño. Si no la tienes, elige **En este navegador**. La primera vez descarga un modelo de voz y lo deja guardado.

## Un paso más: qué pasa por dentro

![Eliges un video, la página saca el texto y las capturas, y descargas un ZIP para una inteligencia artificial.](docs/images/how-it-works.es.svg)

Eliges un video, la página saca el texto y las capturas, y descargas un ZIP. Las capturas se hacen en tu computador y no salen de él. Si transcribes en el servidor, el audio viaja a Cloudflare y puede pasar a Groq, dos empresas externas.

Para probar cambios en tu equipo necesitas [Git](https://git-scm.com/downloads) y [Python](https://www.python.org/downloads/). Escribe esto en una terminal, la ventana donde se dan órdenes con texto, y abre `http://localhost:8000`:

```bash
git clone https://github.com/SVN11X/transcribe
cd transcribe/src
python -m http.server 8000
```

## Para profundizar

Estos documentos están en inglés.

| Si quieres | Lee |
| --- | --- |
| Ver las funciones y las carpetas | [Referencia](docs/reference.md) |
| Montar tu propio servidor | [Worker](worker/README.md) |
| Saber hacia dónde va | [Objetivos](docs/goals.md) |

## Contribuir

Abre un [issue](https://github.com/SVN11X/transcribe/issues), una nota pública para avisar de un problema o proponer un cambio.

## Licencia

El código usa la licencia [MIT](LICENSE), que permite usarlo y modificarlo.
