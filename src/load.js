import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACO_GLTF_CONFIG, DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const draco = new DRACOLoader();
draco.setDecoderPath(DRACO_GLTF_CONFIG);
const loader = new GLTFLoader().setDRACOLoader(draco);

/** Loads a model from public/room. */
export const loadModel = (name) => loader.loadAsync(`${import.meta.env.BASE_URL}room/${name}.glb`);
