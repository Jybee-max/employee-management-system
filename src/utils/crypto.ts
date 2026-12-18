// AES-256-GCM encryption for the phone field (Web Crypto API, no extra packages).
const PREFIX = 'enc:v1:'
const PASSPHRASE = import.meta.env.VITE_PHONE_ENC_KEY as string | undefined
const encoder = new TextEncoder()
const decoder = new TextDecoder()

let keyPromise: Promise<CryptoKey> | null = null

function getKey(): Promise<CryptoKey> {
    if (!PASSPHRASE) throw new Error('VITE_PHONE_ENC_KEY is not set')
    keyPromise ??= crypto.subtle
        .importKey('raw', encoder.encode(PASSPHRASE), 'PBKDF2', false, ['deriveKey'])
        .then((base) =>
            crypto.subtle.deriveKey(
                { name: 'PBKDF2', salt: encoder.encode('ems-phone-v1'), iterations: 100000, hash: 'SHA-256' },
                base,
                { name: 'AES-GCM', length: 256 },
                false,
                ['encrypt', 'decrypt'],
            ),
        )
    return keyPromise
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

export async function encryptPhone(plain: string): Promise<string> {
    if (!plain || plain.startsWith(PREFIX)) return plain
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getKey(), encoder.encode(plain)))
    const out = new Uint8Array(iv.length + cipher.length)
    out.set(iv)
    out.set(cipher, iv.length)
    return PREFIX + toBase64(out)
}

export async function decryptPhone(stored: string): Promise<string> {
    if (!stored.startsWith(PREFIX)) return stored // old plaintext rows (e.g. seed data)
    try {
        const raw = fromBase64(stored.slice(PREFIX.length))
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, await getKey(), raw.slice(12))
        return decoder.decode(plain)
    } catch {
        return '[unable to decrypt]'
    }
}
