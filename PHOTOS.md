# Photography

Site photography is currently hotlinked from Unsplash in the HTML under `public/`. There is no `build.py` or central `PHOTOS` map; edit the relevant page's image URL and review the attribution in [`public/credits.html`](public/credits.html).

To prepare a local replacement, install Pillow and run:

```sh
python3 tools/prepare_photos.py photos-in/
```

The helper writes resized JPEGs to `public/assets/photos/`. Update the relevant page to use `/assets/photos/<slot>.jpg`, then run `npm run build`. The helper accepts these slots: `home-hero`, `home-careers`, `about-hero`, `about-why`, `brands-hero`, `brands-opencora`, `brands-omnicora`, `services-hero`, `partners-hero`, `careers-hero`, and `insights-featured`.

Social links are listed in the footer of each page under `public/`.
