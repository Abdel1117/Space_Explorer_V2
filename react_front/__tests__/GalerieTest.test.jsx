import Galerie from "../src/pages/Galerie/Galerie"
import { getPageItems } from "../src/componants/Pagination/Pagination"
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const TOTAL = 45

/* Simule l'API paginée : /image/getImage?page=X&limit=Y */
const makeImage = (n) => ({ _id: `id${n}`, image: `image${n}.jpg`, imageDesc: `Image ${n}`, Slugs: ['Planète', 'Systeme Solaire'] })

const pagedResponse = (url) => {
    const params = new URL(url, 'http://localhost').searchParams
    const limit = Number(params.get('limit'))
    const totalPages = Math.ceil(TOTAL / limit)
    const page = Math.min(Number(params.get('page')), totalPages)
    const start = (page - 1) * limit
    const images = Array.from({ length: Math.min(limit, TOTAL - start) }, (_, i) => makeImage(start + i + 1))
    return { images, page, totalPages, total: TOTAL, limit }
}

const renderGalerie = (path = '/galerie') => render(
    <MemoryRouter initialEntries={[path]}>
        <Galerie />
    </MemoryRouter>
)

beforeEach(() => {
    window.scrollTo = vi.fn()
    global.fetch = vi.fn((url) => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(pagedResponse(url)),
    }));
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("Galerie", () => {
    it("affiche la première page de 20 images", async () => {
        renderGalerie()
        expect(screen.getByRole('heading', { name: 'Galerie' })).toBeInTheDocument()

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch.mock.calls[0][0]).toContain('/image/getImage?page=1&limit=20')

        const images = await screen.findAllByAltText(/^Image \d+$/);
        expect(images.length).toBe(20);
        expect(screen.getByText(/45 images · page 1 sur 3/)).toBeInTheDocument()
    })

    it("charge la page suivante avec la pagination", async () => {
        renderGalerie()
        await screen.findByAltText('Image 1');

        fireEvent.click(screen.getByRole('button', { name: 'Page suivante' }))

        await screen.findByAltText('Image 21');
        expect(fetch.mock.calls.at(-1)[0]).toContain('page=2&limit=20')
        expect(screen.queryByAltText('Image 1')).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    })

    it("lit la page dans l'URL et affiche la dernière page incomplète", async () => {
        renderGalerie('/galerie?page=3')
        const images = await screen.findAllByAltText(/^Image \d+$/);
        expect(images.length).toBe(5);
        expect(screen.getByRole('button', { name: 'Page suivante' })).toBeDisabled()
    })

    it("ouvre la visionneuse, navigue au clavier et se ferme avec Échap", async () => {
        renderGalerie()
        const thumbnail = await screen.findByAltText('Image 1');
        fireEvent.click(thumbnail)

        const dialog = screen.getByRole('dialog')
        expect(within(dialog).getByAltText('Image 1')).toBeInTheDocument()
        expect(within(dialog).getByText('Image 1 sur 45')).toBeInTheDocument()
        expect(within(dialog).getByText('Planète · Systeme Solaire')).toBeInTheDocument()

        fireEvent.keyDown(document, { key: 'ArrowRight' })
        expect(within(dialog).getByAltText('Image 2')).toBeInTheDocument()
        expect(within(dialog).getByText('Image 2 sur 45')).toBeInTheDocument()

        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it("affiche une erreur et permet de réessayer", async () => {
        global.fetch = vi.fn()
            .mockResolvedValueOnce({ ok: false, status: 500, json: () => Promise.resolve({}) })
            .mockImplementation((url) => Promise.resolve({ ok: true, json: () => Promise.resolve(pagedResponse(url)) }))
        vi.spyOn(console, 'error').mockImplementation(() => { })

        renderGalerie()
        fireEvent.click(await screen.findByRole('button', { name: /Réessayer/ }))

        await waitFor(() => expect(screen.getAllByAltText(/^Image \d+$/).length).toBe(20))
        expect(fetch).toHaveBeenCalledTimes(2)
    })
});

describe("getPageItems", () => {
    it("garde au plus 7 éléments avec des points de suspension", () => {
        expect(getPageItems(1, 3)).toEqual([1, 2, 3])
        expect(getPageItems(2, 12)).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 12])
        expect(getPageItems(6, 12)).toEqual([1, 'start-ellipsis', 5, 6, 7, 'end-ellipsis', 12])
        expect(getPageItems(11, 12)).toEqual([1, 'start-ellipsis', 8, 9, 10, 11, 12])
    })
})
