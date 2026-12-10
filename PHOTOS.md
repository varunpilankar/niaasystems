# Photos

Photos are free-licence Unsplash images, hotlinked from images.unsplash.com and shown in greyscale so they sit in the NIAA palette.
The slot-to-photo map is `PHOTOS` at the top of `build.py` (photo id, alt text, photographer). Credits appear on /credits automatically.

To swap a photo: change its id in `PHOTOS` and rebuild. To use your own file instead, save it as `assets/photos/<slot>.jpg` (see tools/prepare_photos.py); a local file wins over the Unsplash one.
Slots: home-hero, brands-hero, brands-opencora, brands-omnicora, about-hero, about-why, services-hero, partners-hero, careers-hero, home-careers, insights-featured.
Social links are listed in the footer of each page under `public/`; edit those HTML files to update them.
