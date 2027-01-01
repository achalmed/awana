/**
 * PIEZAS DE PRENSA (2026-10-12, fase 9.4; del editor de piezas, Awana, desde E4b, 2026-10-20): el registro. Noticias
 * procesadas con el prompt de prensa (bloque `pieza-de-prensa`), notas y comunicados, cada una con clase, fuente, temas,
 * acción sugerida, estado y responsable. Lista con filtros y búsqueda; tarjeta por pieza; detalle con el cuerpo, el
 * enlace y el cambio de estado y responsable (`PATCH`); «Nueva pieza» con entrada doble: formulario a mano o desde el
 * resultado del prompt (`POST /api/piezas/pegar` da la vista previa y `POST /api/piezas` guarda).
 *
 * Lo del anfitrión, por Tiqsi web: la tabla del pegado (pieza «pegado.Resultado»), la constancia del pegado (servicio
 * «pegado.registrar»), el texto de un mensaje del chat («chat.texto_de_mensaje») y la elección a mano o desde el prompt;
 * sin ellos (sola), «Nueva pieza» es el formulario a mano. Dentro de Prensa (Qillqa) va sin su marco (`sinMarco`) y
 * «Hacer la pieza gráfica» lleva a donde diga `rutaEditor`.
 *
 * Dirección: `/piezas/registro[?nueva=1][&pegar=<id de mensaje>]` (en Qillqa, `/prensa?ver=noticias…`).
 *
 * En pantalla se llaman NOTICIAS (2026-12-16, Edison: «por qué piezas siempre está vacía»): «pieza» es lo que se diseña
 * en el estudio; este registro guarda noticias, notas y comunicados. En el código y la API siguen siendo «piezas».
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import ButtonBase from '@mui/material/ButtonBase'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Alert from '@mui/material/Alert'
import Link from '@mui/material/Link'
import LinearProgress from '@mui/material/LinearProgress'
import Snackbar from '@mui/material/Snackbar'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import SearchIcon from '@mui/icons-material/Search'
import AddIcon from '@mui/icons-material/Add'
import NewspaperOutlinedIcon from '@mui/icons-material/NewspaperOutlined'
import BrushOutlinedIcon from '@mui/icons-material/BrushOutlined'
import { useNavigate } from 'react-router'
import { CURSIVA, referenciaNoticia } from '@qillqa/tiqsi/apa'
import { BarraModulo, ElegirEntrada, EstadoVacio, Marco, PALETA, Pieza as PiezaDelAnfitrion, api, hay, hayPieza, rol, servicio } from '@qillqa/tiqsi'

/** Alguien del equipo (`GET /api/piezas/equipo`). */
interface MiembroEquipo { id: number; nombre_completo: string; rol: string; cargo?: string }
/** Lo que se aplicó de un pegado (la tabla del pegado del anfitrión lo entrega al aplicar). */
interface PegadoAplicado {
  tipo: string
  version: number | null
  fuente: string
  texto: string
  campos_propuestos: Record<string, unknown>
  aceptadas: Set<string>
  rechazadas: string[]
}
/** El texto de un mensaje del chat (un pegado que llega desde el chat), del anfitrión. */
async function textoDeMensaje(mid: number): Promise<string> {
  const traer = servicio<(m: number) => Promise<string>>('chat.texto_de_mensaje')
  if (!traer) throw new Error('El chat no está disponible.')
  return traer(mid)
}

export interface Pieza {
  id: number
  clase: string
  clase_texto: string
  titular: string
  bajada: string
  cuerpo: string
  fuente: string
  enlace: string
  fecha: string
  ambito: string
  temas: string[]
  relevancia: string
  accion_sugerida: string
  cita: string
  estado: string
  responsable_id: number | null
  responsable: string
  origen: string
  creado_en: string | null
}
interface Lista { piezas: Pieza[]; clases: { v: string; t: string }[]; estados: string[] }

const ESTADO: Record<string, { t: string; color: string }> = {
  registrada: { t: 'Registrada', color: PALETA.guinda },
  en_trabajo: { t: 'En trabajo', color: PALETA.info },
  publicada: { t: 'Publicada', color: PALETA.exito },
  archivada: { t: 'Archivada', color: PALETA.textoTenue },
}
const ACCION: Record<string, string> = {
  pronunciamiento: 'Pronunciamiento', pedido_de_informacion: 'Pedido de información', visita: 'Visita',
  agenda: 'Agendar', difundir: 'Difundir', archivar: 'Archivar',
}
const estadoDe = (v: string) => ESTADO[v] ?? { t: v, color: PALETA.textoTenue }
// La fuente de una pieza, en APA 7 (2026-11-16, Edison: «las fuentes deben ser estrictamente en sistema APA, en todo el
// sistema Qillqa y sus brazos»; qillqa/docs/decisiones.md §Toda fuente, en APA 7): el titular, la fecha, el medio en
// cursiva y el enlace entero, con `referenciaNoticia` de Tiqsi. Sin medio ni enlace no hay fuente que citar.
const referenciaDe = (p: Pick<Pieza, 'titular' | 'fuente' | 'fecha' | 'enlace'>) =>
  (p.titular.trim() && (p.fuente.trim() || p.enlace.trim()) ? referenciaNoticia(p.titular, p.fuente, p.fecha, '', p.enlace, CURSIVA) : '')

/** La referencia en pantalla: el medio en cursiva y la URL entera como enlace, partiendo línea donde haga falta. */
function Referencia({ texto, enlaces = true }: { texto: string; enlaces?: boolean }) {
  const trozos = texto.split(new RegExp(`(${CURSIVA[0]}[^${CURSIVA[1]}]*${CURSIVA[1]}|https?://\\S+)`))
  return (
    <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
      {trozos.map((t, i) => (t.startsWith(CURSIVA[0]) ? <i key={i}>{t.slice(1, -1)}</i>
        : enlaces && /^https?:\/\//.test(t) ? <Link key={i} href={t} target="_blank" rel="noopener">{t}</Link> : t))}
    </Box>
  )
}

const fechaCorta = (iso: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso || '')

/** El formulario en memoria (todo texto; `temas` separado por comas). */
interface Formulario {
  clase: string; titular: string; bajada: string; cuerpo: string; fuente: string; enlace: string; fecha: string
  ambito: string; temas: string; relevancia: string; accion_sugerida: string; cita: string; estado: string; responsable_id: number | ''
}
const VACIO: Formulario = {
  clase: 'noticia_local', titular: '', bajada: '', cuerpo: '', fuente: '', enlace: '', fecha: '', ambito: '', temas: '',
  relevancia: '', accion_sugerida: '', cita: '', estado: 'registrada', responsable_id: '',
}
const aTexto = (v: unknown) => (Array.isArray(v) ? v.map(String).join(', ') : v == null ? '' : String(v))

function TarjetaPieza({ p, alAbrir }: { p: Pieza; alAbrir: () => void }) {
  const est = estadoDe(p.estado)
  return (
    <ButtonBase onClick={alAbrir} sx={{ display: 'block', width: '100%', textAlign: 'left', p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', '&:hover': { borderColor: 'primary.light' } }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
        <Typography sx={{ fontWeight: 600, fontSize: 14, flex: 1, minWidth: 0, lineHeight: 1.3 }}>{p.titular}</Typography>
        <Chip size="small" label={est.t} sx={{ height: 20, fontSize: 11, bgcolor: `${est.color}1A`, color: est.color, fontWeight: 600, flexShrink: 0 }} />
      </Box>
      <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ mt: 0.25 }}>
        {[p.clase_texto, p.ambito].filter(Boolean).join(' · ')}
      </Typography>
      {referenciaDe(p) && (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.25 }}><Referencia texto={referenciaDe(p)} enlaces={false} /></Typography>
      )}
      {(p.temas.length > 0 || p.accion_sugerida || p.responsable) && (
        <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ mt: 0.5 }}>
          {p.accion_sugerida && <Box component="span" sx={{ color: PALETA.aviso, fontWeight: 600 }}>{ACCION[p.accion_sugerida] ?? p.accion_sugerida} · </Box>}
          {[...p.temas.slice(0, 4), p.responsable ?? ''].filter(Boolean).join(' · ')}
        </Typography>
      )}
    </ButtonBase>
  )
}

export interface PropsPiezas {
  /** Dentro de la página de otro (Prensa): sin el marco propio. */
  sinMarco?: boolean
  /** A dónde lleva «Hacer la pieza gráfica» (el editor abierto para esa pieza). */
  rutaEditor?: (id: number) => string
}

export default function Piezas({ sinMarco, rutaEditor = (id) => `/piezas?pieza=${id}` }: PropsPiezas) {
  const tema = useTheme()
  const celular = useMediaQuery(tema.breakpoints.down('sm'))
  const [consulta, setConsulta] = useSearchParams()
  const [lista, setLista] = useState<Lista | null>(null)
  const [equipo, setEquipo] = useState<MiembroEquipo[]>([])
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  const [clase, setClase] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const soloLectura = rol() === 'invitado'
  const navegar = useNavigate()
  // Alta: a mano o desde el prompt (entrada doble); el texto del chat llega por `?pegar=`.
  const [anclaNueva, setAnclaNueva] = useState<HTMLElement | null>(null)
  const [nueva, setNueva] = useState<'manual' | 'prompt' | null>(null)
  const [form, setForm] = useState<Formulario>(VACIO)
  const [pegado, setPegado] = useState<PegadoAplicado | null>(null)
  const [textoPegar, setTextoPegar] = useState('')
  const [guardando, setGuardando] = useState(false)
  // Detalle.
  const [abierta, setAbierta] = useState<Pieza | null>(null)

  const cargar = useCallback(async () => {
    const p = new URLSearchParams()
    if (q.trim()) p.set('q', q.trim())
    if (estado) p.set('estado', estado)
    if (clase) p.set('clase', clase)
    try {
      setLista(await api<Lista>(`/api/piezas?${p}`))
      setError('')
    } catch (e) {
      setLista({ piezas: [], clases: [], estados: [] })
      setError(e instanceof Error ? e.message : 'No se pudieron leer las noticias.')
    }
  }, [q, estado, clase])
  useEffect(() => {
    const t = setTimeout(() => void cargar(), q ? 300 : 0)
    return () => clearTimeout(t)
  }, [cargar, q])
  useEffect(() => {
    api<MiembroEquipo[]>('/api/piezas/equipo').then(setEquipo).catch(() => setEquipo([]))
  }, [])

  // `?nueva=1` abre el formulario; `?pegar=<mid>` trae el bloque del chat ya leído.
  useEffect(() => {
    const mid = Number(consulta.get('pegar') ?? '')
    const pideNueva = consulta.get('nueva') === '1'
    if (!mid && !pideNueva) return
    const c = new URLSearchParams(consulta)
    ;['pegar', 'nueva'].forEach((k) => c.delete(k))
    setConsulta(c, { replace: true })
    if (soloLectura) return
    if (mid) {
      textoDeMensaje(mid)
        .then((t) => { setForm(VACIO); setPegado(null); setTextoPegar(t); setNueva('prompt') })
        .catch(() => { setError('No se pudo traer el mensaje del chat; pegue el texto a mano.'); setForm(VACIO); setNueva('prompt') })
    } else if (pideNueva) {
      setForm(VACIO)
      setPegado(null)
      setNueva('manual')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consulta])

  const abrirNueva = (modo: 'manual' | 'prompt') => {
    setForm(VACIO)
    setPegado(null)
    setTextoPegar('')
    setNueva(modo)
  }
  const poner = (k: keyof Formulario, v: string | number | '') => setForm((f) => ({ ...f, [k]: v }))
  const guardar = async () => {
    if (!form.titular.trim()) return
    setGuardando(true)
    setError('')
    try {
      const cuerpo = {
        ...form,
        titular: form.titular.trim().slice(0, 300),
        temas: form.temas.split(',').map((t) => t.trim()).filter(Boolean),
        responsable_id: form.responsable_id === '' ? null : Number(form.responsable_id),
        pegado: Boolean(pegado),
      }
      const p = await api<Pieza>('/api/piezas', { method: 'POST', body: JSON.stringify(cuerpo) })
      // La constancia de lo pegado, en el registro de pegados del anfitrión (secundaria: sola, no se guarda).
      if (pegado) {
        const { pegado: _, ...aplicados } = cuerpo
        void servicio<(d: Record<string, unknown>) => Promise<void>>('pegado.registrar')?.({
          tipo: pegado.tipo, version: pegado.version, fuente: pegado.fuente, texto: pegado.texto,
          campos_propuestos: pegado.campos_propuestos, campos_aplicados: aplicados, rechazados: pegado.rechazadas,
          entidad: `pieza:${p.id}`,
        })
      }
      setNueva(null)
      setAviso(`Pieza registrada: ${p.titular}`)
      void cargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar la noticia.')
    } finally {
      setGuardando(false)
    }
  }
  const cambiar = async (p: Pieza, cambios: Partial<Pick<Pieza, 'estado' | 'responsable_id'>>) => {
    try {
      const n = await api<Pieza>(`/api/piezas/${p.id}`, { method: 'PATCH', body: JSON.stringify(cambios) })
      setAbierta({ ...n, responsable: equipo.find((m) => m.id === n.responsable_id)?.nombre_completo ?? '' })
      void cargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar.')
    }
  }

  const clases = lista?.clases ?? []
  const estados = useMemo(() => (lista?.estados.length ? lista.estados : Object.keys(ESTADO)), [lista])
  const campo = (k: keyof Formulario, etiqueta: string, extra: Record<string, unknown> = {}) => (
    <TextField key={k} size="small" fullWidth label={etiqueta} value={form[k]} onChange={(e) => poner(k, e.target.value)} {...extra} />
  )

  // Desde el prompt, solo si el anfitrión da la tabla del pegado y la elección (sola: el formulario a mano).
  const conPrompt = hayPieza('pegado.Resultado') && hay('ElegirEntrada')
  const contenido = (
    <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: { xs: 1.5, sm: 2.5 }, maxWidth: 1200, width: '100%', mx: 'auto', minWidth: 0 }}>
      <BarraModulo
        alActualizar={cargar}
        principal={!soloLectura && (
          <Button variant="contained" startIcon={<AddIcon />} fullWidth={celular}
            onClick={(e) => (conPrompt ? setAnclaNueva(e.currentTarget) : abrirNueva('manual'))}>Nueva noticia</Button>
        )}
      >
        <TextField
          size="small" placeholder="Buscar en titulares y cuerpo" value={q} onChange={(e) => setQ(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          sx={{ flex: '1 1 220px', minWidth: 0 }}
        />
        <TextField size="small" select label="Estado" value={estado} onChange={(e) => setEstado(e.target.value)} sx={{ minWidth: 140, flex: { xs: '1 1 140px', sm: '0 0 auto' } }}>
          <MenuItem value="">Todos</MenuItem>
          {estados.map((s) => <MenuItem key={s} value={s}>{estadoDe(s).t}</MenuItem>)}
        </TextField>
        <TextField size="small" select label="Clase" value={clase} onChange={(e) => setClase(e.target.value)} sx={{ minWidth: 160, flex: { xs: '1 1 140px', sm: '0 0 auto' } }}>
          <MenuItem value="">Todas</MenuItem>
          {clases.map((c) => <MenuItem key={c.v} value={c.v}>{c.t}</MenuItem>)}
        </TextField>
      </BarraModulo>
      {error && <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setError('')}>{error}</Alert>}
      {lista === null && <LinearProgress />}
      {lista && lista.piezas.length === 0 && (
        <EstadoVacio icono={<NewspaperOutlinedIcon />} titulo="Sin noticias registradas" texto={q || estado || clase ? 'Ninguna coincide con los filtros.' : 'Registre la primera con «Nueva noticia».'} />
      )}
      {lista && lista.piezas.length > 0 && (
        <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {lista.piezas.map((p) => <TarjetaPieza key={p.id} p={p} alAbrir={() => setAbierta(p)} />)}
        </Box>
      )}

      {conPrompt && (
        <ElegirEntrada
          ancla={anclaNueva}
          alCerrar={() => setAnclaNueva(null)}
          tipo="pieza-de-prensa"
          alManual={() => abrirNueva('manual')}
          alPrompt={() => abrirNueva('prompt')}
        />
      )}

      {/* Alta: el mismo formulario; «desde el prompt» lo precede la caja de pegado, que lo llena. */}
      <Dialog open={nueva !== null} onClose={guardando ? undefined : () => setNueva(null)} fullWidth maxWidth="md" fullScreen={celular} scroll="paper">
        <DialogTitle>Nueva noticia</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {nueva === 'prompt' && (
            <PiezaDelAnfitrion
              pieza="pegado.Resultado"
              ruta="/api/piezas/pegar"
              tipos={['pieza-de-prensa']}
              actual={{ ...form, temas: form.temas.split(',').map((t) => t.trim()).filter(Boolean) }}
              abiertoAlInicio
              textoInicial={textoPegar || undefined}
              etiquetaBoton="Pegar el resultado del prompt"
              alAplicar={(campos: Record<string, unknown>, aplicado: PegadoAplicado) => {
                setForm((f) => ({
                  ...f,
                  ...Object.fromEntries(Object.entries(campos).filter(([k]) => k in VACIO && k !== 'responsable_id').map(([k, v]) => [k, aTexto(v)])),
                }))
                setPegado(aplicado)
              }}
              propuestas={(r: { propuestas?: unknown }) => {
                const parecidas = (r.propuestas as { parecidas?: { id: number; titular: string; estado: string }[] } | undefined)?.parecidas ?? []
                return parecidas.length ? <Alert severity="warning" sx={{ py: 0 }}>Parecida a: {parecidas.map((x) => `«${x.titular}» (${estadoDe(x.estado).t})`).join('; ')}.</Alert> : null
              }}
            />
          )}
          {pegado && <Alert severity="success" sx={{ py: 0 }}>Formulario llenado con el pegado: revise y registre.</Alert>}
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
            <TextField size="small" select fullWidth label="Clase" value={form.clase} onChange={(e) => poner('clase', e.target.value)}>
              {(clases.length ? clases : [{ v: 'noticia_local', t: 'Noticia local' }]).map((c) => <MenuItem key={c.v} value={c.v}>{c.t}</MenuItem>)}
            </TextField>
            {campo('fecha', 'Fecha', { type: 'date', InputLabelProps: { shrink: true } })}
          </Box>
          {campo('titular', 'Titular', { required: true, autoFocus: nueva === 'manual' })}
          {campo('bajada', 'Bajada')}
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
            {campo('fuente', 'Medio o fuente', { helperText: 'Quien publica (el medio, la página o la entidad)' })}
            {campo('ambito', 'Ámbito')}
          </Box>
          {campo('enlace', 'Enlace', { type: 'url' })}
          {referenciaDe(form) && (
            <Typography variant="caption" color="text.secondary" component="div">
              La fuente, en APA 7: <Referencia texto={referenciaDe(form)} />
            </Typography>
          )}
          {campo('temas', 'Temas (separados por comas)')}
          {campo('cuerpo', 'Cuerpo', { multiline: true, minRows: 4, maxRows: 14 })}
          {campo('relevancia', 'Relevancia para el despacho', { multiline: true, minRows: 2 })}
          {campo('cita', 'Cita atribuida')}
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}>
            <TextField size="small" select fullWidth label="Acción sugerida" value={form.accion_sugerida} onChange={(e) => poner('accion_sugerida', e.target.value)}>
              <MenuItem value="">Sin definir</MenuItem>
              {Object.entries(ACCION).map(([v, t]) => <MenuItem key={v} value={v}>{t}</MenuItem>)}
            </TextField>
            <TextField size="small" select fullWidth label="Estado" value={form.estado} onChange={(e) => poner('estado', e.target.value)}>
              {estados.map((s) => <MenuItem key={s} value={s}>{estadoDe(s).t}</MenuItem>)}
            </TextField>
            <TextField size="small" select fullWidth label="Responsable" value={form.responsable_id} onChange={(e) => poner('responsable_id', e.target.value === '' ? '' : Number(e.target.value))}>
              <MenuItem value="">Sin responsable</MenuItem>
              {equipo.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre_completo}</MenuItem>)}
            </TextField>
          </Box>
          {guardando && <LinearProgress />}
        </DialogContent>
        <DialogActions sx={{ px: { xs: 1.5, sm: 3 }, flexWrap: 'wrap', gap: 1 }}>
          <Button color="inherit" onClick={() => setNueva(null)} disabled={guardando}>Cancelar</Button>
          <Button variant="contained" onClick={() => void guardar()} disabled={guardando || !form.titular.trim()}>Registrar</Button>
        </DialogActions>
      </Dialog>

      {/* Detalle: cuerpo completo, enlace, y estado y responsable que se cambian aquí. */}
      <Dialog open={abierta !== null} onClose={() => setAbierta(null)} fullWidth maxWidth="md" fullScreen={celular} scroll="paper">
        {abierta && (
          <>
            <DialogTitle sx={{ pr: 2 }}>
              <Typography component="span" sx={{ fontWeight: 600, fontSize: 16, lineHeight: 1.3, display: 'block' }}>{abierta.titular}</Typography>
              <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
                {[abierta.clase_texto, fechaCorta(abierta.fecha), abierta.ambito, abierta.origen === 'pegado' ? 'desde el prompt' : ''].filter(Boolean).join(' · ')}
              </Typography>
            </DialogTitle>
            <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
                <TextField size="small" select fullWidth label="Estado" value={abierta.estado} disabled={soloLectura} onChange={(e) => void cambiar(abierta, { estado: e.target.value })}>
                  {estados.map((s) => <MenuItem key={s} value={s}>{estadoDe(s).t}</MenuItem>)}
                </TextField>
                <TextField size="small" select fullWidth label="Responsable" value={abierta.responsable_id ?? ''} disabled={soloLectura}
                  onChange={(e) => void cambiar(abierta, { responsable_id: e.target.value === '' ? null : Number(e.target.value) })}>
                  <MenuItem value="">Sin responsable</MenuItem>
                  {equipo.map((m) => <MenuItem key={m.id} value={m.id}>{m.nombre_completo}</MenuItem>)}
                </TextField>
              </Box>
              {(abierta.temas.length > 0 || abierta.accion_sugerida) && (
                <Typography variant="body2" color="text.secondary">
                  {abierta.accion_sugerida ? `Acción: ${ACCION[abierta.accion_sugerida] ?? abierta.accion_sugerida}${abierta.temas.length ? ' · ' : ''}` : ''}{abierta.temas.join(' · ')}
                </Typography>
              )}
              {abierta.bajada && <Typography variant="body2" sx={{ fontWeight: 600 }}>{abierta.bajada}</Typography>}
              {abierta.cuerpo && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{abierta.cuerpo}</Typography>}
              {abierta.cita && <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.secondary', borderLeft: '1px solid', borderColor: 'divider', pl: 1.5 }}>{abierta.cita}</Typography>}
              {abierta.relevancia && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Relevancia para el despacho</Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{abierta.relevancia}</Typography>
                </Box>
              )}
              {/* La fuente en APA 7, con el enlace entero (2026-11-16). */}
              {referenciaDe(abierta) && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Fuente</Typography>
                  <Typography variant="body2"><Referencia texto={referenciaDe(abierta)} /></Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              {/* La pieza gráfica se hace en el estudio y queda en la Mediateca vinculada a esta pieza (2026-10-20). */}
              {!soloLectura && <Button startIcon={<BrushOutlinedIcon />} onClick={() => navegar(rutaEditor(abierta.id))}>Hacer la pieza gráfica</Button>}
            </DialogActions>
          </>
        )}
      </Dialog>

      <Snackbar open={Boolean(aviso)} autoHideDuration={5000} onClose={() => setAviso('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" onClose={() => setAviso('')}>{aviso}</Alert>
      </Snackbar>
    </Box>
  )
  return sinMarco ? contenido : <Marco modulo="piezas" fondo={PALETA.fondo}>{contenido}</Marco>
}
