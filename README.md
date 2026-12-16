# Nepal Himalaya map

Every recorded expedition in the Nepal Himalaya from 1905 to 2019, on a 3D map.

[Open the live map](https://himalayas-map.s3.eu-west-1.amazonaws.com/index.html)

![Everest selected on the 3D map, with its statistics and the skyline of the whole range](docs/screenshot.jpg)

## What you can do

- Fly to any of 392 peaks, and circle the view if you like.
- Use the skyline at the bottom to move along the range. It shows every peak by longitude and height.
- Replay the history. Peaks fill in when they are first climbed, and rings show how many climbers were there each year.
- Read the numbers for each peak: summits, deaths, ages, seasons, nationalities and causes of death.
- Change the light between dawn, day, dusk and night, and save the view as a picture.
- Share a link to a peak, such as `#/peak/EVER`.

## How it is built

Vue 3, Pinia and Mapbox GL JS, as native ES modules. There is no build step and no `node_modules`: an import map in `index.html` tells the browser where to find the libraries. The charts and the skyline are hand-written SVG.

```text
index.html            entry page and import map
src/
  App.js              layout
  components/         Vue components, with the charts in components/charts/
  stores/             Pinia stores: peak data and filters, interface state
  composables/        hash links, year playback, element size
  map/                PeaksMap class: all Mapbox code, with no Vue in it
  constants/ utils/   settings and small pure functions
assets/               styles, photos and data/peaks.json
scripts/              data build
data_raw/             source data
notebooks/            original 2021 data preparation, kept for reference
```

## Run it

Serve the folder with any static server, then open <http://localhost:8000>.

```text
python -m http.server 8000
```

## Deploy it

Copy the site files to the S3 bucket. The second command sets the content type of the JavaScript files, because browsers refuse modules with a wrong type and the AWS CLI can guess it wrong on Windows.

```text
aws s3 sync . s3://himalayas-map --exclude "*" --include "*.html" --include "favicon.ico" --include "assets/*" --exclude "assets/videos/*"
aws s3 sync src s3://himalayas-map/src --content-type text/javascript
```

## Rebuild the data

```text
uv run scripts/build_data.py
```

The script writes `assets/data/peaks.json`. It also repairs these problems in the 2021 export:

- `members.csv` was cut at 65,535 rows, so almost everything after 2015 was missing. The script uses the [TidyTuesday copy](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-09-22) of the same database, which goes up to spring 2019.
- 23 peaks without a position now have one, and 8 wrong positions are corrected. See `scripts/coord_overrides.csv`.
- The Makalu article was split over three different peaks.

76 of the 468 peaks in the database still have no reliable position, so they are not on the map.

## Sources

- Expeditions and peaks: [The Himalayan Database](https://www.himalayandatabase.com/)
- Positions: OpenStreetMap contributors, [PeakVisor](https://peakvisor.com/adm/nepal.html), [Explore Himalaya](https://www.explorehimalaya.com/peak-climbing-resources/identified-peaks-of-nepal/), [Cultural Treks](https://www.culturaltreks.com/expedition-information/peak-openedfor-expedition-2.html)
- Everest photo: [Luca Galuzzi](https://commons.wikimedia.org/wiki/File:Everest_North_Face_toward_Base_Camp_Tibet_Luca_Galuzzi_2006.jpg), CC BY-SA 2.5, resized

The original 2021 version (jQuery, Bootstrap and Plotly) is at tag [`v1.0.0`](https://github.com/botivegh/himalaya-data-map/tree/v1.0.0).
