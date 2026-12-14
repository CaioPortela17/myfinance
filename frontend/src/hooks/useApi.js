import { useCallback, useEffect, useRef, useState } from 'react'
import api, { errorMessage } from '../services/api'

// Busca dados de um endpoint e expõe { data, loading, error, reload }.
// Recarrega automaticamente quando a URL ou os parâmetros mudam.
export function useApi(url, params) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState(null)
  const key = JSON.stringify(params || {})
  const requestId = useRef(0)

  const load = useCallback(async () => {
    if (!url) return
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(url, { params: JSON.parse(key) })
      if (id === requestId.current) setData(res.data)
    } catch (err) {
      if (id === requestId.current) setError(errorMessage(err))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [url, key])

  useEffect(() => {
    load()
  }, [load])

  return { data, loading, error, reload: load, setData }
}
