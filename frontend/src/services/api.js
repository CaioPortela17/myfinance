import axios from 'axios'

export const TOKEN_KEY = 'myfinance:token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 20000,
})

// Envia o token JWT em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Sessão expirada: limpa o token e avisa o AuthContext
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('myfinance:logout'))
    }
    return Promise.reject(error)
  }
)

// Mensagem amigável a partir de um erro do axios
export function errorMessage(error, fallback = 'Algo deu errado. Tente novamente.') {
  if (error?.response?.data?.mensagem) return error.response.data.mensagem
  if (error?.code === 'ECONNABORTED') return 'O servidor demorou para responder. Tente novamente.'
  if (error?.message === 'Network Error') return 'Sem conexão com o servidor.'
  return fallback
}

export default api
