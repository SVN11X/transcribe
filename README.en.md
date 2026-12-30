[Lee esta página en español](README.md)

# transcribe

A web page that turns a video into text and images, so an artificial intelligence can understand it.

**[Open the page](https://svn11x.github.io/transcribe/)**

![The page with the title Prepare a video so an AI understands it, in Spanish, and the box to choose the video.](docs/images/capture-page.en.svg)

## The idea in one minute

You have the recording of a meeting or a class. You want an artificial intelligence to summarize it, but you cannot give it the video.

1. **🎬 Choose.** You drag the video to the page. The video is not uploaded anywhere.
2. **🎧 Transcribe.** The page turns what is said into text.
3. **🖼️ Capture.** It saves pictures of the screen when it changes, for example when a slide changes.
4. **📦 Download.** You get a ZIP with the text and the pictures to upload to the artificial intelligence.

## Words you will find

| Word | What it means |
| --- | --- |
| Transcript | The text of what is said. |
| ZIP | A file that packs several files into one. |
| Voice model | The program that listens to the audio and writes the words. |
| Server | A computer somewhere else that does a job for you. |
| Key | A password to use the server. |

## Quick start

There is nothing to install. [Open the page](https://svn11x.github.io/transcribe/) and choose a video, preferably mp4 or webm. Choose how to get the text. Then press **Generar documento** (create document) and **Descargar ZIP** (download ZIP). The page is in Spanish.

![Three options for the text: on the server with a key, in your browser with a voice model, or paste your own.](docs/images/text-options.en.svg)

The server option asks for a key that the owner hands out. If you do not have it, choose **En este navegador** (in this browser). The first time it downloads a voice model and keeps it.

## One step further: what happens inside

![You choose a video, the page gets the text and the screenshots, and you download a ZIP for an artificial intelligence.](docs/images/how-it-works.en.svg)

You choose a video, the page gets the text and the screenshots, and you download a ZIP. The screenshots are made on your computer and do not leave it. If you transcribe on the server, the audio travels to Cloudflare and may go on to Groq, two outside companies.

To try changes on your computer you need [Git](https://git-scm.com/downloads) and [Python](https://www.python.org/downloads/). Type this in a terminal, the window where you give orders with text, and open `http://localhost:8000`:

```bash
git clone https://github.com/SVN11X/transcribe
cd transcribe/src
python -m http.server 8000
```

## Go deeper

| If you want to | Read |
| --- | --- |
| See the features and the folders | [Reference](docs/reference.md) |
| Set up your own server | [Worker](worker/README.md) |
| Know where it is going | [Goals](docs/goals.md) |

## Contributing

Open an [issue](https://github.com/SVN11X/transcribe/issues), a public note to report a problem or propose a change.

## License

The code uses the [MIT](LICENSE) license, which allows using and changing it.
