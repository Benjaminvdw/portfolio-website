import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { preloadGoldPendant } from '../utils/goldPendantLoader.js'

// Exact attachment offsets measured from Blender (0.1x scale, Blender +X/+Z -> Three +X/+Y)
const ATTACH_LEFT = new THREE.Vector3(-1.064, -0.062, 0.0)
const ATTACH_RIGHT = new THREE.Vector3(1.194, 0.026, 0.0)

// Top off-screen chain anchor positions (natural necklace V-angle)
const TOP_ANCHOR_LEFT = new THREE.Vector3(-2.65, 2.35, 0.0)
const TOP_ANCHOR_RIGHT = new THREE.Vector3(2.75, 2.35, 0.0)

const LINKS_PER_SIDE = 30

// Module-level caches so StrictMode & remounts never rebuild textures or link geometry
let cachedEnvTexture = null
let cachedLinkGeo = null

/**
 * Exact procedural equirectangular studio reflection map that produced the deep glossy bronze-core
 * + blazing champagne-gold bevel look. Builds in <0.4ms (zero PMREM compile stall).
 */
function getGoldStudioEnvTexture() {
    if (cachedEnvTexture) return cachedEnvTexture

    const w = 128
    const h = 64
    const data = new Uint8Array(w * h * 4)

    for (let y = 0; y < h; y++) {
        const v = (y + 0.5) / h
        const phi = (v - 0.5) * Math.PI
        const dirY = Math.sin(phi)
        const cosP = Math.cos(phi)

        for (let x = 0; x < w; x++) {
            const u = (x + 0.5) / w
            const theta = (u - 0.5) * Math.PI * 2
            const dirX = Math.sin(theta) * cosP
            const dirZ = Math.cos(theta) * cosP

            // Deep obsidian studio ambient base
            let r = 0.08
            let g = 0.06
            let b = 0.11

            // Overhead warm champagne softbox bar
            const topBar =
                Math.max(0, 1 - Math.abs(dirY - 0.55) / 0.34) *
                Math.max(0, 1 - Math.abs(dirX) / 0.92) *
                (dirZ > -0.2 ? 1 : 0.35)
            r += topBar * 1.95
            g += topBar * 1.72
            b += topBar * 1.25

            // Upper-left warm gold key panel
            const keyDot = Math.max(0, dirX * -0.62 + dirY * 0.42 + dirZ * 0.66)
            const keySpot = Math.pow(keyDot, 5)
            r += keySpot * 1.85
            g += keySpot * 1.55
            b += keySpot * 1.05

            // Upper-right cool-lavender rim panel matching site palette
            const rimDot = Math.max(0, dirX * 0.72 + dirY * 0.34 + dirZ * 0.6)
            const rimSpot = Math.pow(rimDot, 6)
            r += rimSpot * 1.05
            g += rimSpot * 0.98
            b += rimSpot * 1.35

            // Soft front fill so cursive faces hold deep burnished gold tone
            const fillDot = Math.max(0, dirZ)
            const fillBand = Math.pow(fillDot, 2) * Math.max(0, 1 - Math.abs(dirY + 0.05) / 0.55)
            r += fillBand * 0.92
            g += fillBand * 0.78
            b += fillBand * 0.55

            // Lower warm bounce
            if (dirY < 0) {
                const bounce = Math.min(1, -dirY * 1.2)
                r += bounce * 0.42
                g += bounce * 0.28
                b += bounce * 0.12
            }

            const idx = (y * w + x) * 4
            data[idx] = Math.min(255, Math.round(Math.min(1, r / (1 + r * 0.35)) * 255))
            data[idx + 1] = Math.min(255, Math.round(Math.min(1, g / (1 + g * 0.35)) * 255))
            data[idx + 2] = Math.min(255, Math.round(Math.min(1, b / (1 + b * 0.35)) * 255))
            data[idx + 3] = 255
        }
    }

    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat)
    tex.mapping = THREE.EquirectangularReflectionMapping
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.LinearFilter
    tex.minFilter = THREE.LinearFilter
    tex.needsUpdate = true
    cachedEnvTexture = tex
    return tex
}

function getChainLinkGeometry() {
    if (!cachedLinkGeo) {
        const geom = new THREE.TorusGeometry(0.044, 0.0135, 8, 16)
        geom.scale(0.76, 1.38, 0.92)
        geom.computeVertexNormals()
        cachedLinkGeo = geom
    }
    return cachedLinkGeo
}

export default function HeroHybridScene({ active, pointerRef, wakeSignalRef }) {
    const containerRef = useRef(null)
    const activeRef = useRef(active)
    const wakeRef = useRef(null)

    useEffect(() => {
        const container = containerRef.current
        if (!container) return

        const width = container.clientWidth || window.innerWidth
        const height = container.clientHeight || window.innerHeight

        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
        })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
        renderer.setSize(width, height)
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.18
        renderer.domElement.style.display = 'block'
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.background = new THREE.Color('#0c0a14')
        scene.environment = getGoldStudioEnvTexture()

        const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40)
        camera.position.set(0, 0, 6.1)

        // Exact 3-light studio rig matching the reference screenshot
        const keyLight = new THREE.DirectionalLight('#fff2da', 2.6)
        keyLight.position.set(-2.6, 2.2, 4.4)
        scene.add(keyLight)

        const rimLight = new THREE.DirectionalLight('#c4bcff', 1.1)
        rimLight.position.set(3.2, 1.4, 2.4)
        scene.add(rimLight)

        const cursorLight = new THREE.PointLight('#ffe5b0', 7.5, 10, 1.6)
        cursorLight.position.set(0, 0.5, 2.4)
        scene.add(cursorLight)

        // 1. Crisp 1080p Obsidian Cotton Cloth Backdrop (2 triangles, 0 CPU normal work)
        const clothGeo = new THREE.PlaneGeometry(7.2, 4.05, 1, 1)
        const texLoader = new THREE.TextureLoader()
        const clothTex = texLoader.load('/obsidian-cloth.webp', (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace
            tex.needsUpdate = true
            startLoop()
        })

        const clothMat = new THREE.MeshBasicMaterial({ map: clothTex })
        const clothMesh = new THREE.Mesh(clothGeo, clothMat)
        clothMesh.position.z = -0.22
        scene.add(clothMesh)

        // 2. Exact 24k Mirror-Gold PBR Material + Lightweight Flat Drop-Shadow Material
        const goldMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color('#f7be38'),
            metalness: 1.0,
            roughness: 0.18,
            envMapIntensity: 1.9,
        })

        const shadowMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color('#040308'),
            transparent: true,
            opacity: 0.44,
            depthWrite: false,
        })

        // 3. Instanced 3D Gold Chain Links (1 draw call)
        const linkGeo = getChainLinkGeometry()
        const totalLinks = LINKS_PER_SIDE * 2
        const chainInstanced = new THREE.InstancedMesh(linkGeo, goldMat, totalLinks)
        chainInstanced.frustumCulled = false
        scene.add(chainInstanced)

        // 4. Pendant Group + Preloaded Blender "stands out" Mesh (+ flat drop shadow)
        const pendantGroup = new THREE.Group()
        scene.add(pendantGroup)

        let disposed = false
        preloadGoldPendant().then((textGeo) => {
            if (disposed || !textGeo) return
            const shadowMesh = new THREE.Mesh(textGeo, shadowMat)
            shadowMesh.position.set(0.06, -0.09, -0.14)
            shadowMesh.scale.set(1.01, 1.01, 0.2)
            pendantGroup.add(shadowMesh)

            const textMesh = new THREE.Mesh(textGeo, goldMat)
            pendantGroup.add(textMesh)
            phys.needsInitialPose = true
            startLoop()
        })

        // Necklace stays resting in its dropped-down pose with heavy, richly dampened cursor-brush sway
        const phys = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            parallaxX: 0,
            parallaxY: 0,
            rotX: 0,
            rotY: 0,
            rotZ: 0,
            vrx: 0,
            vry: 0,
            vrz: 0,
            sagLeft: 0.36,
            sagRight: 0.36,
            prevMouseX: 0,
            prevMouseY: 0,
            hasPrevMouse: false,
            needsInitialPose: true,
        }

        // Reusable vectors/matrices (zero per-frame GC allocations)
        const dummy = new THREE.Object3D()
        const pStart = new THREE.Vector3()
        const pEnd = new THREE.Vector3()
        const pCtrl = new THREE.Vector3()
        const pCur = new THREE.Vector3()
        const pNext = new THREE.Vector3()
        const tangent = new THREE.Vector3()
        const upAxis = new THREE.Vector3(0, 1, 0)
        const qAlign = new THREE.Quaternion()
        const qTwist = new THREE.Quaternion()
        const leftWorld = new THREE.Vector3()
        const rightWorld = new THREE.Vector3()

        const updateChainSide = (startIndex, anchorTop, attachBottom, sagAmount, sideSign) => {
            pStart.copy(anchorTop)
            pEnd.copy(attachBottom)

            pCtrl.set(
                (pStart.x + pEnd.x) * 0.5 + sideSign * (0.28 + sagAmount * 0.45) - phys.vx * 0.03,
                Math.min(pStart.y, pEnd.y) - sagAmount * 0.55 + (pStart.y - pEnd.y) * 0.18,
                (pStart.z + pEnd.z) * 0.5
            )

            const evalQuad = (t, out) => {
                const inv = 1 - t
                out.x = inv * inv * pStart.x + 2 * inv * t * pCtrl.x + t * t * pEnd.x
                out.y = inv * inv * pStart.y + 2 * inv * t * pCtrl.y + t * t * pEnd.y
                out.z = inv * inv * pStart.z + 2 * inv * t * pCtrl.z + t * t * pEnd.z
                return out
            }

            for (let i = 0; i < LINKS_PER_SIDE; i++) {
                const t = (i + 0.5) / LINKS_PER_SIDE
                const tNext = Math.min(1, t + 0.02)
                evalQuad(t, pCur)
                evalQuad(tNext, pNext)
                tangent.subVectors(pNext, pCur).normalize()

                qAlign.setFromUnitVectors(upAxis, tangent)
                qTwist.setFromAxisAngle(upAxis, i % 2 === 0 ? 0 : Math.PI * 0.5)
                dummy.position.copy(pCur)
                dummy.quaternion.copy(qAlign).multiply(qTwist)
                dummy.scale.set(1, 1, 1)
                dummy.updateMatrix()
                chainInstanced.setMatrixAt(startIndex + i, dummy.matrix)
            }
        }

        const fitCameraToAspect = (w, h) => {
            const aspect = w / Math.max(h, 1)
            camera.aspect = aspect
            camera.position.z = aspect < 1.35 ? 6.1 * (1.35 / aspect) : 6.1
            camera.updateProjectionMatrix()

            const vFov = THREE.MathUtils.degToRad(camera.fov)
            const dist = camera.position.z + 0.22
            const visH = 2 * Math.tan(vFov * 0.5) * dist
            const visW = visH * aspect
            const scale = Math.max(visW / 7.2, visH / 4.05) * 1.12
            clothMesh.scale.set(scale, scale, 1)
        }
        fitCameraToAspect(width, height)

        let rafId = 0
        let lastTime = performance.now()
        let settledFrames = 0

        const animate = (now) => {
            rafId = 0
            if (disposed) return

            const dt = Math.min((now - lastTime) / 1000, 0.04)
            lastTime = now

            const ptr = pointerRef.current || { nx: 0, ny: 0 }
            const worldMouseX = ptr.nx * 2.6
            const worldMouseY = ptr.ny * 1.45

            let mouseMoved = false
            if (activeRef.current) {
                if (phys.hasPrevMouse) {
                    const mdx = worldMouseX - phys.prevMouseX
                    const mdy = worldMouseY - phys.prevMouseY
                    if (Math.abs(mdx) > 0.0015 || Math.abs(mdy) > 0.0015) {
                        mouseMoved = true
                        const dvx = mdx / Math.max(dt, 0.008)
                        const dvy = mdy / Math.max(dt, 0.008)
                        // Heavy, richly dampened physical nudge when brushing cursor near "stands out"
                        const distToPendant = Math.hypot(worldMouseX - phys.x, worldMouseY - phys.y)
                        if (distToPendant < 1.45) {
                            const influence = (1 - distToPendant / 1.45) * 0.016
                            phys.vx += THREE.MathUtils.clamp(dvx, -4.5, 4.5) * influence
                            phys.vy += THREE.MathUtils.clamp(dvy, -4.5, 4.5) * influence * 0.55
                            phys.vrz += THREE.MathUtils.clamp(-dvx, -4.5, 4.5) * influence * 0.1
                            phys.vry += THREE.MathUtils.clamp(dvx, -4.5, 4.5) * influence * 0.13
                            phys.vrx += THREE.MathUtils.clamp(-dvy, -4.5, 4.5) * influence * 0.09
                        }
                    }
                }
                phys.prevMouseX = worldMouseX
                phys.prevMouseY = worldMouseY
                phys.hasPrevMouse = true
            } else {
                phys.hasPrevMouse = false
            }

            // Over-damped heavy gold pendulum spring (smooth, weighty settle with zero bounce)
            const ax = -20.0 * phys.x - 9.5 * phys.vx
            const ay = -26.0 * phys.y - 10.5 * phys.vy
            phys.vx += ax * dt
            phys.vy += ay * dt
            phys.x = THREE.MathUtils.clamp(phys.x + phys.vx * dt, -0.16, 0.16)
            phys.y = THREE.MathUtils.clamp(phys.y + phys.vy * dt, -0.11, 0.11)

            phys.vrx += (-28.0 * phys.rotX - 10.5 * phys.vrx) * dt
            phys.vry += (-22.0 * phys.rotY - 9.5 * phys.vry + phys.vx * 0.28) * dt
            phys.vrz += (-26.0 * phys.rotZ - 10.0 * phys.vrz - phys.vx * 0.22) * dt
            phys.rotX = THREE.MathUtils.clamp(phys.rotX + phys.vrx * dt, -0.08, 0.08)
            phys.rotY = THREE.MathUtils.clamp(phys.rotY + phys.vry * dt, -0.12, 0.12)
            phys.rotZ = THREE.MathUtils.clamp(phys.rotZ + phys.vrz * dt, -0.07, 0.07)

            // Smooth mouse parallax for the 3D gold chain & pendant differentiated from the cloth and overlay text
            const targetParX = activeRef.current ? ptr.nx * 0.105 : 0
            const targetParY = activeRef.current ? ptr.ny * 0.068 : 0
            const parFollow = 1 - Math.exp(-5.5 * dt)
            phys.parallaxX += (targetParX - phys.parallaxX) * parFollow
            phys.parallaxY += (targetParY - phys.parallaxY) * parFollow

            const parallaxMoving =
                Math.abs(targetParX - phys.parallaxX) > 0.0006 ||
                Math.abs(targetParY - phys.parallaxY) > 0.0006

            const pendantMoving =
                phys.needsInitialPose ||
                parallaxMoving ||
                Math.abs(phys.x) > 0.0008 ||
                Math.abs(phys.y) > 0.0008 ||
                Math.abs(phys.vx) > 0.0015 ||
                Math.abs(phys.vy) > 0.0015 ||
                Math.abs(phys.rotX) > 0.0008 ||
                Math.abs(phys.rotY) > 0.0008 ||
                Math.abs(phys.rotZ) > 0.0008 ||
                Math.abs(phys.vrx) > 0.0015 ||
                Math.abs(phys.vry) > 0.0015 ||
                Math.abs(phys.vrz) > 0.0015

            if (pendantMoving) {
                phys.needsInitialPose = false
                pendantGroup.position.set(phys.x + phys.parallaxX, phys.y + phys.parallaxY, 0.08)
                pendantGroup.rotation.set(
                    phys.rotX - phys.parallaxY * 0.35,
                    phys.rotY + phys.parallaxX * 0.42,
                    phys.rotZ
                )
                pendantGroup.updateMatrixWorld(true)

                leftWorld.copy(ATTACH_LEFT).applyMatrix4(pendantGroup.matrixWorld)
                rightWorld.copy(ATTACH_RIGHT).applyMatrix4(pendantGroup.matrixWorld)

                updateChainSide(0, TOP_ANCHOR_LEFT, leftWorld, phys.sagLeft, -1)
                updateChainSide(LINKS_PER_SIDE, TOP_ANCHOR_RIGHT, rightWorld, phys.sagRight, 1)
                chainInstanced.instanceMatrix.needsUpdate = true
            }

            const targetLightX = worldMouseX * 0.85
            const targetLightY = worldMouseY * 0.65 + 0.45
            cursorLight.position.x += (targetLightX - cursorLight.position.x) * Math.min(1, dt * 7)
            cursorLight.position.y += (targetLightY - cursorLight.position.y) * Math.min(1, dt * 7)

            // Subtle camera parallax adding depth between the obsidian cloth and floating 24k gold chain
            const targetCamX = activeRef.current ? ptr.nx * 0.14 : 0
            const targetCamY = activeRef.current ? ptr.ny * 0.095 : 0
            camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 5.0)
            camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 5.0)
            camera.lookAt(0, 0, 0)

            renderer.render(scene, camera)

            const lightMoving =
                Math.abs(targetLightX - cursorLight.position.x) > 0.008 ||
                Math.abs(targetLightY - cursorLight.position.y) > 0.008
            const camMoving =
                Math.abs(targetCamX - camera.position.x) > 0.0008 ||
                Math.abs(targetCamY - camera.position.y) > 0.0008

            if (mouseMoved || pendantMoving || lightMoving || camMoving) {
                settledFrames = 0
                rafId = requestAnimationFrame(animate)
            } else {
                settledFrames += 1
                if (settledFrames < 8) {
                    rafId = requestAnimationFrame(animate)
                }
            }
        }

        const startLoop = () => {
            settledFrames = 0
            if (!rafId && !disposed) {
                lastTime = performance.now()
                rafId = requestAnimationFrame(animate)
            }
        }
        wakeRef.current = startLoop
        if (wakeSignalRef) {
            wakeSignalRef.current = startLoop
        }

        startLoop()

        const ro = new ResizeObserver(() => {
            const w = container.clientWidth
            const h = container.clientHeight
            if (!w || !h) return
            renderer.setSize(w, h)
            fitCameraToAspect(w, h)
            renderer.render(scene, camera)
        })
        ro.observe(container)

        return () => {
            disposed = true
            cancelAnimationFrame(rafId)
            ro.disconnect()
            if (wakeSignalRef && wakeSignalRef.current === startLoop) {
                wakeSignalRef.current = null
            }
            clothGeo.dispose()
            clothMat.dispose()
            clothTex.dispose()
            goldMat.dispose()
            shadowMat.dispose()
            renderer.dispose()
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement)
            }
        }
    }, [pointerRef, wakeSignalRef])

    useEffect(() => {
        activeRef.current = active
        if (active && wakeRef.current) {
            wakeRef.current()
        }
    }, [active])

    return <div ref={containerRef} className="h-full w-full" />
}
