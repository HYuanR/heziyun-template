export function readNewsPageData(kind) {
    const script = document.getElementById('hezi-seo-news')
    if (!script) return null

    try {
        const data = JSON.parse(script.textContent)
        return data?.kind === kind ? data : null
    } catch {
        return null
    }
}
