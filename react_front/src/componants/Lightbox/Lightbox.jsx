import React, { useEffect, useRef, useState } from 'react'
import { HiOutlineXMark, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlinePhoto } from 'react-icons/hi2'

const FOCUSABLE = 'button, a[href]'

/* Garde le focus clavier dans la visionneuse tant qu'elle est ouverte */
function trapFocus(event, container) {
    if (!container) return
    const nodes = [...container.querySelectorAll(FOCUSABLE)]
    if (nodes.length === 0) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    const active = document.activeElement

    if (!container.contains(active)) {
        event.preventDefault()
        first.focus()
    } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
    }
}

/* Image de la visionneuse, avec un repli si le fichier est introuvable */
function LightboxImage({ src, alt }) {
    const [failed, setFailed] = useState(false)

    if (failed) {
        return (
            <div role='img' aria-label={alt} className='flex flex-col items-center gap-3 text-indigo-100/70'>
                <HiOutlinePhoto className='w-12 h-12' aria-hidden='true' />
                <span className='text-sm'>Image indisponible</span>
            </div>
        )
    }

    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className='max-w-full max-h-[calc(100vh-11rem)] object-contain rounded-md shadow-[0_24px_60px_rgba(0,0,0,0.55)] motion-safe:animate-lightbox-in'
        />
    )
}

const controlClass ='grid place-items-center w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 aria-disabled:opacity-30 aria-disabled:pointer-events-none'

/**
 * Visionneuse plein écran.
 * images: [{ src, alt, caption, details }]
 */
export default function Lightbox({ images, index, onIndexChange, onClose, positionLabel }) {
    const dialogRef = useRef(null)
    const closeRef = useRef(null)
    const image = images[index]
    const hasPrev = index > 0
    const hasNext = index < images.length - 1

    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose()
            } else if (event.key === 'ArrowLeft' && hasPrev) {
                onIndexChange(index - 1)
            } else if (event.key === 'ArrowRight' && hasNext) {
                onIndexChange(index + 1)
            } else if (event.key === 'Tab') {
                trapFocus(event, dialogRef.current)
            }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [index, hasPrev, hasNext, onClose, onIndexChange])

    /* Bloque le défilement de la page derrière la visionneuse */
    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        closeRef.current?.focus()
        return () => {
            document.body.style.overflow = previousOverflow
        }
    }, [])

    if (!image) return null

    return (
        <div
            ref={dialogRef}
            role='dialog'
            aria-modal='true'
            aria-label='Visionneuse d’images'
            className='fixed inset-0 z-50 flex flex-col bg-[#0d0c22] motion-safe:animate-fade-in-fast'
        >
            <div className='flex items-center justify-between gap-4 px-4 sm:px-6 py-3'>
                <p className='text-sm text-indigo-100/70 tabular-nums'>{positionLabel}</p>
                <button ref={closeRef} type='button' onClick={onClose} aria-label='Fermer' className={controlClass}>
                    <HiOutlineXMark className='w-5 h-5' aria-hidden='true' />
                </button>
            </div>

            <div
                className='relative flex-1 min-h-0 flex items-center justify-center px-4 sm:px-20'
                onClick={(event) => event.target === event.currentTarget && onClose()}
            >
                <LightboxImage key={image.src} src={image.src} alt={image.alt} />

                <button
                    type='button'
                    onClick={() => hasPrev && onIndexChange(index - 1)}
                    aria-disabled={!hasPrev}
                    aria-label='Image précédente'
                    className={`${controlClass} absolute left-2 sm:left-5 top-1/2 -translate-y-1/2`}
                >
                    <HiOutlineChevronLeft className='w-5 h-5' aria-hidden='true' />
                </button>
                <button
                    type='button'
                    onClick={() => hasNext && onIndexChange(index + 1)}
                    aria-disabled={!hasNext}
                    aria-label='Image suivante'
                    className={`${controlClass} absolute right-2 sm:right-5 top-1/2 -translate-y-1/2`}
                >
                    <HiOutlineChevronRight className='w-5 h-5' aria-hidden='true' />
                </button>
            </div>

            <div className='px-4 sm:px-6 pt-3 pb-5 text-center'>
                {image.caption &&
                    <p className='mx-auto max-w-[65ch] text-sm sm:text-base text-white'>{image.caption}</p>
                }
                {image.details &&
                    <p className='mt-1 text-xs sm:text-sm text-indigo-100/70'>{image.details}</p>
                }
            </div>
        </div>
    )
}
