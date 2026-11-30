import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { initialCryptos } from '../data/cryptos'
import { fetchCryptos } from '../services/cryptoService'
import type { AppStatus } from '../types/app'
import { useFavoritesStore } from '../store/favoritesStore'
import { formatCurrency } from '../utils/formatCurrency'

function CryptoDetailPage() {
  const { id } = useParams()

  // Registro admitido por la aplicación que corresponde al identificador de la URL.
  const supportedCrypto = initialCryptos.find((item) => item.id === id)

  const isFavorite = useFavoritesStore((state) =>
    id ? state.favoriteIds.includes(id) : false,
  )
  const toggleFavorite = useFavoritesStore(
    (state) => state.toggleFavorite,
  )

  const [currentPrice, setCurrentPrice] = useState<number | null>(null)
  const [status, setStatus] = useState<AppStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!supportedCrypto) {
      return
    }

    const cryptoId = supportedCrypto.id
    const controller = new AbortController()

    async function loadPrice() {
      try {
        const result = await fetchCryptos('usd', controller.signal)
        const current = result.find((item) => item.id === cryptoId)

        if (!current) {
          setStatus('empty')
          return
        }

        setCurrentPrice(current.price)
        setStatus('success')
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Ocurrió un error inesperado al consultar la cotización.',
        )
        setStatus('error')
      }
    }

    loadPrice()

    return () => controller.abort()
  }, [supportedCrypto, reloadKey])

  function handleRetry() {
    setStatus('loading')
    setReloadKey((previous) => previous + 1)
  }

  if (!supportedCrypto) {
    return (
      <main className="container main-content">
        <section className="query-panel">
          <h1>Criptomoneda no encontrada</h1>
          <p>
            No encontramos una criptomoneda con el identificador solicitado.
          </p>

          <Link to="/" className="secondary-button">
            Volver a cotizaciones
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="container main-content">
      <section className="intro">
        <p className="eyebrow">DETALLE DE COTIZACIÓN</p>
        <h1>{supportedCrypto.name}</h1>
        <p className="intro-text">
          Información de la criptomoneda seleccionada.
        </p>
      </section>

      <section className="query-panel">
        <h2>{supportedCrypto.name}</h2>

        <p>
          <strong>Identificador:</strong> {supportedCrypto.id}
        </p>

        <p>
          <strong>Símbolo:</strong> {supportedCrypto.symbol.toUpperCase()}
        </p>

        <p aria-live="polite">
          <strong>Precio:</strong>{' '}
          {status === 'loading' && 'Consultando el precio actual...'}
          {status === 'success' &&
            currentPrice !== null &&
            formatCurrency(currentPrice, 'usd')}
          {status === 'empty' && 'No hay una cotización disponible en este momento.'}
          {status === 'error' && 'No disponible.'}
        </p>

        {status === 'error' && (
          <div role="alert">
            <p>{errorMessage}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={handleRetry}
            >
              Reintentar
            </button>
          </div>
        )}

        <p>
          <strong>Favorita:</strong>{' '}
          {isFavorite ? 'Sí' : 'No'}
        </p>

        <button
          type="button"
          className="secondary-button"
          onClick={() => toggleFavorite(supportedCrypto.id)}
          aria-pressed={isFavorite}
        >
          {isFavorite ? '★ Quitar de favoritos' : '☆ Agregar a favoritos'}
        </button>

        <Link to="/" className="secondary-button">
          Volver a cotizaciones
        </Link>
      </section>
    </main>
  )
}

export default CryptoDetailPage
