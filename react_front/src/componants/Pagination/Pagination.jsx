import React from 'react'
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2'

/*
 * Liste des pages à afficher, toujours 7 éléments au plus pour que la barre ne change pas de largeur :
 * 1 2 3 4 5 … 12   |   1 … 5 6 7 … 12   |   1 … 8 9 10 11 12
 */
export function getPageItems(current, total) {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1)
    }
    if (current <= 4) {
        return [1, 2, 3, 4, 5, 'end-ellipsis', total]
    }
    if (current >= total - 3) {
        return [1, 'start-ellipsis', total - 4, total - 3, total - 2, total - 1, total]
    }
    return [1, 'start-ellipsis', current - 1, current, current + 1, 'end-ellipsis', total]
}

const stepClass = 'inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500'

export default function Pagination({ page, totalPages, onPageChange, className = '' }) {
    if (!totalPages || totalPages <= 1) {
        return null
    }

    return (
        <nav aria-label='Pagination' className={`flex items-center justify-center gap-1 sm:gap-2 ${className}`}>
            <button
                type='button'
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                aria-label='Page précédente'
                className={stepClass}
            >
                <HiOutlineChevronLeft className='w-4 h-4' aria-hidden='true' />
                <span className='hidden sm:inline'>Précédente</span>
            </button>

            {/* Mobile : un simple repère, les numéros prennent trop de place */}
            <p className='sm:hidden px-2 text-sm text-gray-700 dark:text-gray-200 tabular-nums'>
                Page {page} sur {totalPages}
            </p>

            <ul className='hidden sm:flex items-center gap-1'>
                {getPageItems(page, totalPages).map((item) =>
                    typeof item === 'number' ?
                        <li key={item}>
                            <button
                                type='button'
                                onClick={() => item !== page && onPageChange(item)}
                                aria-label={`Page ${item}`}
                                aria-current={item === page ? 'page' : undefined}
                                className={`h-10 min-w-[2.5rem] px-2 rounded-lg text-sm font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#252525] ${item === page
                                    ? 'bg-violet-600 text-white'
                                    : 'text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/10'
                                    }`}
                            >
                                {item}
                            </button>
                        </li>
                        :
                        <li key={item} aria-hidden='true' className='w-8 text-center text-sm text-gray-500 dark:text-gray-400 select-none'>
                            …
                        </li>
                )}
            </ul>

            <button
                type='button'
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                aria-label='Page suivante'
                className={stepClass}
            >
                <span className='hidden sm:inline'>Suivante</span>
                <HiOutlineChevronRight className='w-4 h-4' aria-hidden='true' />
            </button>
        </nav>
    )
}
