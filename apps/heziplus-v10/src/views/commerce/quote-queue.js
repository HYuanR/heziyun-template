// Share the limit across overlapping batches in one page, never across users.
const MAX_QUOTES = 6

export function createQuoteQueue() {
    let available = MAX_QUOTES
    const waiting = []

    return async function runQuotes(rows, signal, request) {
        let next = 0
        async function worker() {
            while (!signal.aborted && next < rows.length) {
                const row = rows[next++]
                if (available) available--
                else await new Promise(resolve => waiting.push(resolve))
                try {
                    if (!signal.aborted) await request(row, signal)
                } finally {
                    // Hand the slot directly to the oldest waiter, even after cancellation.
                    if (waiting.length) waiting.shift()()
                    else available++
                }
            }
        }
        await Promise.all(Array.from({ length: Math.min(rows.length, MAX_QUOTES) }, worker))
    }
}
