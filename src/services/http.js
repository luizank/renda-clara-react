export async function requestJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  })

  let payload
  try {
    payload = await response.json()
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('A API retornou uma resposta inválida.', { cause: error })
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('A API retornou uma resposta inválida.')
  }
  if (!response.ok) {
    throw new Error(payload.message || payload.error || `A API respondeu com o erro ${response.status}.`)
  }
  return payload
}
