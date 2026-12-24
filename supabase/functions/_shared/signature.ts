// Signature des webhooks. Les deux équipes partagent un secret, et chaque message porte
// une empreinte calculée avec ce secret. Sans lui, impossible de fabriquer un faux message.
// Format de l'en-tête : t=<secondes depuis 1970>,v1=<HMAC SHA-256 de "t.corps" en hexadécimal>

export const ENTETE_SIGNATURE = 'x-evenement-signature'
const TOLERANCE_SECONDES = 300

const octets = (texte: string) => new TextEncoder().encode(texte)

function importerCle(secret: string) {
  if (!secret) throw new Error('Le secret des webhooks est vide')
  return crypto.subtle.importKey('raw', octets(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

export async function signer(corps: string, secret: string, maintenant = Date.now()): Promise<string> {
  const t = Math.floor(maintenant / 1000)
  const empreinte = await crypto.subtle.sign('HMAC', await importerCle(secret), octets(`${t}.${corps}`))
  const hexa = [...new Uint8Array(empreinte)].map((o) => o.toString(16).padStart(2, '0')).join('')
  return `t=${t},v1=${hexa}`
}

export async function signatureValide(corps: string, entete: string | null, secret: string, maintenant = Date.now()): Promise<boolean> {
  const cle = await importerCle(secret)
  const morceaux = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(entete ?? '')
  if (!morceaux) return false
  // Un vieux message recopié par quelqu'un d'autre est refusé après 5 minutes.
  if (Math.abs(maintenant / 1000 - Number(morceaux[1])) > TOLERANCE_SECONDES) return false
  const empreinte = Uint8Array.from(morceaux[2].match(/../g)!, (h) => parseInt(h, 16))
  return crypto.subtle.verify('HMAC', cle, empreinte, octets(`${morceaux[1]}.${corps}`))
}
