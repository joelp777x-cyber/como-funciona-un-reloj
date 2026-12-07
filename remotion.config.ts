import {Config} from '@remotion/cli/config';

// Solo SVG en DOM: no hace falta ANGLE ni GPU, así que el render corre igual en
// un portátil y en GitHub Actions.
Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
