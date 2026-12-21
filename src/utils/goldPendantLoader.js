import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

let cachedTextGeoPromise = null

export function preloadGoldPendant() {
    if (!cachedTextGeoPromise) {
        cachedTextGeoPromise = new Promise((resolve) => {
            const loader = new GLTFLoader()
            loader.load(
                '/stands-out-necklace.glb',
                (gltf) => {
                    let textMesh = null
                    gltf.scene.traverse((child) => {
                        if (!child.isMesh) return
                        const count = child.geometry?.attributes?.position?.count ?? 0
                        if (!textMesh || count > (textMesh.geometry?.attributes?.position?.count ?? 0)) {
                            textMesh = child
                        }
                    })
                    resolve(textMesh ? textMesh.geometry : null)
                },
                undefined,
                () => resolve(null)
            )
        })
    }
    return cachedTextGeoPromise
}
