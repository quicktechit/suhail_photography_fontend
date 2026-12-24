import * as faceapi from "@vladmandic/face-api";

const MODELS = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/";
const MATCH_DISTANCE = 0.5;

let ready: Promise<unknown> | undefined;
const loadModels = () =>
  (ready ??= Promise.all(
    [faceapi.nets.ssdMobilenetv1, faceapi.nets.faceLandmark68Net, faceapi.nets.faceRecognitionNet].map((net) =>
      net.loadFromUri(MODELS),
    ),
  ).catch((error) => {
    ready = undefined; // allow a retry after a network failure
    throw error;
  }));

const detect = async (src: string) => {
  const img = await faceapi.fetchImage(src);
  return faceapi.detectAllFaces(img).withFaceLandmarks().withFaceDescriptors();
};

const cache = new Map<string, Awaited<ReturnType<typeof detect>>>();
async function facesIn(src: string) {
  let faces = cache.get(src);
  if (!faces) cache.set(src, (faces = await detect(src)));
  return faces;
}

/** Returns the photos containing the selfie's face, or null unless the selfie has exactly one face. */
export async function findMatches(selfieUrl: string, pool: string[]): Promise<string[] | null> {
  await loadModels();
  const me = await facesIn(selfieUrl);
  if (me.length !== 1) return null;

  const hits: string[] = [];
  for (const src of pool) {
    try {
      const faces = await facesIn(src);
      if (faces.some((f) => faceapi.euclideanDistance(f.descriptor, me[0].descriptor) < MATCH_DISTANCE)) {
        hits.push(src);
      }
    } catch {
      // Skip unreadable images.
    }
  }
  return hits;
}
