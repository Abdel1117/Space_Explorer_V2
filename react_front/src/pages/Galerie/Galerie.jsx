import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Helmet } from 'react-helmet'
import { useSearchParams } from 'react-router-dom'
import { HiOutlinePhoto, HiOutlineArrowPath } from 'react-icons/hi2'
import Pagination from '../../componants/Pagination/Pagination'
import Lightbox from '../../componants/Lightbox/Lightbox'

export const PAGE_SIZE = 20

const EMPTY_GALLERY = { images: [], page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE }

const imageSrc = (apiUrl, image) => `${apiUrl}/${encodeURI(String(image.image).replace(/\\/g, '/'))}`
const categoriesOf = (image) => (Array.isArray(image.Slugs) ? image.Slugs.filter(Boolean).join(' · ') : '')
const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`

export default function Galerie() {
  const apiUrl = import.meta.env.VITE_API_URL
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = Math.max(1, parseInt(searchParams.get('page'), 10) || 1)

  const [status, setStatus] = useState('loading')
  const [gallery, setGallery] = useState(EMPTY_GALLERY)
  const [reloadKey, setReloadKey] = useState(0)
  const [openIndex, setOpenIndex] = useState(null)
  const [brokenImages, setBrokenImages] = useState(() => new Set())

  const headingRef = useRef(null)
  const tileRefs = useRef([])
  const openIndexRef = useRef(null)
  openIndexRef.current = openIndex

  useEffect(() => {
    const controller = new AbortController()
    setStatus('loading')
    setOpenIndex(null)

    fetch(`${apiUrl}/image/getImage?page=${requestedPage}&limit=${PAGE_SIZE}`, {
      method: 'GET',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then((data) => {
        setGallery({ ...EMPTY_GALLERY, ...data, images: Array.isArray(data.images) ? data.images : [] })
        setStatus('ready')
        // Page hors limites (ex. ?page=99) : l'API renvoie la dernière page, on aligne l'URL dessus
        if (data.page && data.page !== requestedPage) {
          setSearchParams(data.page > 1 ? { page: String(data.page) } : {}, { replace: true })
        }
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        console.error(error)
        setStatus('error')
      })

    return () => controller.abort()
  }, [apiUrl, requestedPage, reloadKey])

  const goToPage = (page) => {
    setSearchParams(page > 1 ? { page: String(page) } : {})
    window.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }

  /* À la fermeture, le focus revient sur la vignette de la dernière image vue */
  const closeLightbox = useCallback(() => {
    tileRefs.current[openIndexRef.current]?.focus()
    setOpenIndex(null)
  }, [])

  const lightboxImages = useMemo(() => gallery.images.map((image) => ({
    src: imageSrc(apiUrl, image),
    alt: image.imageDesc || 'Image de la galerie',
    caption: image.imageDesc,
    details: categoriesOf(image),
  })), [apiUrl, gallery.images])

  const { images, page, totalPages, total, limit } = gallery

  return (
    <section className='min-h-screen w-11/12 2xl:w-10/12 mx-auto pt-8 md:pt-12 pb-16'>
      <Helmet>
        <meta charSet="utf-8" />
        <title>Space Explorer | Galerie</title>
        <meta name="description" content="La galerie de Space Explorer : planètes, étoiles, comètes, vaisseaux et autres clichés venus de l'espace." />
      </Helmet>

      <header className='mb-8 md:mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between'>
        <div className='max-w-2xl'>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className='text-2xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white focus:outline-none'
          >
            Galerie
          </h1>
          <p className='mt-3 text-base md:text-lg text-gray-600 dark:text-gray-300'>
            Planètes, étoiles, comètes et vaisseaux : des clichés venus de l'espace, réunis au même endroit.
          </p>
        </div>
        {status === 'ready' && total > 0 &&
          <p className='shrink-0 text-sm text-gray-600 dark:text-gray-400 tabular-nums'>
            {plural(total, 'image')}
            {totalPages > 1 && <> · page {page} sur {totalPages}</>}
          </p>
        }
      </header>

      {status === 'loading' &&
        <>
          <p role='status' className='sr-only'>Chargement des images…</p>
          <ul aria-hidden='true' className='grid grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 gap-2 sm:gap-3 lg:gap-4'>
            {Array.from({ length: PAGE_SIZE }, (_, i) =>
              <li key={i} className='aspect-[3/2] rounded-xl bg-gray-200 dark:bg-white/[0.06] motion-safe:animate-pulse' />
            )}
          </ul>
        </>
      }

      {status === 'error' &&
        <div role='alert' className='flex flex-col items-center text-center py-20'>
          <p className='text-lg font-medium text-gray-900 dark:text-white'>Impossible de charger les images</p>
          <p className='mt-1 text-gray-600 dark:text-gray-400'>Vérifiez votre connexion, puis réessayez.</p>
          <button
            type='button'
            onClick={() => setReloadKey((key) => key + 1)}
            className='mt-6 inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium px-5 py-2.5 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 dark:focus-visible:ring-violet-800'
          >
            <HiOutlineArrowPath aria-hidden='true' />
            Réessayer
          </button>
        </div>
      }

      {status === 'ready' && images.length === 0 &&
        <div className='flex flex-col items-center text-center py-20'>
          <HiOutlinePhoto className='w-10 h-10 text-gray-400 dark:text-gray-500' aria-hidden='true' />
          <p className='mt-4 text-lg font-medium text-gray-900 dark:text-white'>Aucune image pour le moment</p>
          <p className='mt-1 text-gray-600 dark:text-gray-400'>Les prochains clichés apparaîtront ici dès leur ajout.</p>
        </div>
      }

      {status === 'ready' && images.length > 0 &&
        <>
          <ul className='grid grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 gap-2 sm:gap-3 lg:gap-4'>
            {images.map((image, index) => {
              const key = image._id ?? image.image
              const alt = image.imageDesc || 'Image de la galerie'
              const categories = categoriesOf(image)
              return (
                <li key={key}>
                  <button
                    ref={(node) => { tileRefs.current[index] = node }}
                    type='button'
                    onClick={() => setOpenIndex(index)}
                    className='group relative block w-full aspect-[3/2] overflow-hidden rounded-xl bg-gray-200 dark:bg-white/[0.06] cursor-zoom-in focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F5F5] dark:focus-visible:ring-offset-[#252525]'
                  >
                    {brokenImages.has(key) ?
                      <span role='img' aria-label={alt} className='absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-500 dark:text-gray-400'>
                        <HiOutlinePhoto className='w-8 h-8' aria-hidden='true' />
                        <span className='text-xs'>Image indisponible</span>
                      </span>
                      :
                      <img
                        src={imageSrc(apiUrl, image)}
                        alt={alt}
                        loading={index < 8 ? 'eager' : 'lazy'}
                        decoding='async'
                        onError={() => setBrokenImages((previous) => new Set(previous).add(key))}
                        className='h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.04]'
                      />
                    }
                    <span
                      aria-hidden='true'
                      className='pointer-events-none absolute inset-x-0 bottom-0 px-3 pb-3 pt-12 sm:px-4 sm:pb-4 text-left bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 translate-y-1 transition duration-300 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0'
                    >
                      <span className='block truncate text-sm font-medium text-white'>{image.imageDesc}</span>
                      {categories &&
                        <span className='mt-0.5 block truncate text-xs text-gray-200'>{categories}</span>
                      }
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <Pagination className='mt-10 md:mt-14' page={page} totalPages={totalPages} onPageChange={goToPage} />
        </>
      }

      {openIndex !== null && lightboxImages[openIndex] &&
        <Lightbox
          images={lightboxImages}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={closeLightbox}
          positionLabel={`Image ${(page - 1) * limit + openIndex + 1} sur ${total}`}
        />
      }
    </section>
  )
}
