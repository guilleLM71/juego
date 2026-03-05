import React, { useMemo, useState } from 'react'

type Owner = 'jugador' | 'ia'

type OrganKind = 'cerebro' | 'corazon' | 'estomago' | 'hueso' | 'multiorgano'

type CardKind = 'organo' | 'virus' | 'medicina' | 'tratamiento'

type TratamientoKind = 'ladron' | 'trasplante'

interface MesaOrgan {
  id: string
  kind: OrganKind
  owner: Owner
  virusCount: number
  medCount: number
}

interface Card {
  id: string
  tipo: CardKind
  organ?: OrganKind
  tratamiento?: TratamientoKind
  owner: Owner
}

interface GameState {
  mesaOrganos: MesaOrgan[]
  jugadorMano: Card[]
  iaMano: Card[]
  mazo: Card[]
  descartes: Card[]
  turno: Owner
  mensaje?: string
  ganador?: Owner
}

const organInfo: { kind: OrganKind; nombre: string }[] = [
  { kind: 'cerebro', nombre: 'Cerebro' },
  { kind: 'corazon', nombre: 'Corazón' },
  { kind: 'estomago', nombre: 'Estómago' },
  { kind: 'hueso', nombre: 'Hueso' },
  { kind: 'multiorgano', nombre: 'Órgano multicolor' },
]

const getOrganName = (kind: OrganKind): string =>
  organInfo.find((o) => o.kind === kind)?.nombre ?? kind

const describeMesaEstado = (organ: MesaOrgan): string => {
  if (organ.virusCount > 0 && organ.medCount === 0) return 'Infectado'
  if (organ.medCount === 1 && organ.virusCount === 0) return 'Vacunado'
  if (organ.medCount >= 2 && organ.virusCount === 0) return 'Inmune'
  return 'Sano'
}

const getOrganClassName = (organ: MesaOrgan): string => {
  if (organ.virusCount > 0 && organ.medCount === 0) return 'organ organ--infected'
  if (organ.medCount > 0) return 'organ organ--shielded'
  return 'organ organ--healthy'
}

const shuffle = <T,>(array: T[]): T[] => {
  const copy = [...array]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const buildDeck = (): Card[] => {
  const cards: Card[] = []

  const basicos: OrganKind[] = ['cerebro', 'corazon', 'estomago', 'hueso']

  basicos.forEach((kind) => {
    for (let i = 0; i < 5; i += 1) {
      cards.push({
        id: `org-${kind}-${i}`,
        tipo: 'organo',
        organ: kind,
        owner: 'jugador',
      })
      cards.push({
        id: `org-ia-${kind}-${i}`,
        tipo: 'organo',
        organ: kind,
        owner: 'ia',
      })
    }
  })

  cards.push({
    id: 'org-multi-0',
    tipo: 'organo',
    organ: 'multiorgano',
    owner: 'jugador',
  })
  cards.push({
    id: 'org-multi-ia-0',
    tipo: 'organo',
    organ: 'multiorgano',
    owner: 'ia',
  })

  basicos.forEach((kind) => {
    for (let i = 0; i < 4; i += 1) {
      cards.push({
        id: `virus-${kind}-${i}`,
        tipo: 'virus',
        organ: kind,
        owner: 'jugador',
      })
      cards.push({
        id: `virus-ia-${kind}-${i}`,
        tipo: 'virus',
        organ: kind,
        owner: 'ia',
      })
    }
  })

  cards.push({
    id: 'virus-multi-0',
    tipo: 'virus',
    organ: 'multiorgano',
    owner: 'jugador',
  })
  cards.push({
    id: 'virus-multi-ia-0',
    tipo: 'virus',
    organ: 'multiorgano',
    owner: 'ia',
  })

  basicos.forEach((kind) => {
    for (let i = 0; i < 5; i += 1) {
      cards.push({
        id: `med-${kind}-${i}`,
        tipo: 'medicina',
        organ: kind,
        owner: 'jugador',
      })
      cards.push({
        id: `med-ia-${kind}-${i}`,
        tipo: 'medicina',
        organ: kind,
        owner: 'ia',
      })
    }
  })

  for (let i = 0; i < 5; i += 1) {
    cards.push({
      id: `trat-ladron-${i}`,
      tipo: 'tratamiento',
      tratamiento: 'ladron',
      owner: 'jugador',
    })
    cards.push({
      id: `trat-ladron-ia-${i}`,
      tipo: 'tratamiento',
      tratamiento: 'ladron',
      owner: 'ia',
    })
  }

  for (let i = 0; i < 5; i += 1) {
    cards.push({
      id: `trat-trasplante-${i}`,
      tipo: 'tratamiento',
      tratamiento: 'trasplante',
      owner: 'jugador',
    })
    cards.push({
      id: `trat-trasplante-ia-${i}`,
      tipo: 'tratamiento',
      tratamiento: 'trasplante',
      owner: 'ia',
    })
  }

  const jugadorDeck: Card[] = []
  const iaDeck: Card[] = []
  cards.forEach((c) => {
    if (c.owner === 'jugador') jugadorDeck.push({ ...c, owner: 'jugador' })
    else iaDeck.push({ ...c, owner: 'ia' })
  })

  const combinado = shuffle([...jugadorDeck, ...iaDeck])
  return combinado.slice(0, 68)
}

const robar = (mazo: Card[], cantidad: number): { cartas: Card[]; nuevoMazo: Card[] } => {
  const cartas = mazo.slice(0, cantidad)
  const nuevoMazo = mazo.slice(cantidad)
  return { cartas, nuevoMazo }
}

const contarOrganosSaludables = (mesa: MesaOrgan[], owner: Owner): number => {
  const propios = mesa.filter((o) => o.owner === owner && o.virusCount === 0)
  const tipos = new Set<OrganKind>()
  propios.forEach((o) => {
    tipos.add(o.kind)
  })
  return tipos.size
}

const checkWinner = (mesa: MesaOrgan[]): Owner | undefined => {
  if (contarOrganosSaludables(mesa, 'jugador') >= 4) return 'jugador'
  if (contarOrganosSaludables(mesa, 'ia') >= 4) return 'ia'
  return undefined
}

const describeCard = (card: Card): string => {
  if (card.tipo === 'organo') {
    return `Órgano: ${getOrganName(card.organ ?? 'cerebro')}`
  }
  if (card.tipo === 'virus') {
    if (card.organ === 'multiorgano') return 'Virus multicolor'
    return `Virus para ${getOrganName(card.organ ?? 'cerebro')}`
  }
  if (card.tipo === 'medicina') {
    return `Medicina para ${getOrganName(card.organ ?? 'cerebro')}`
  }
  if (card.tratamiento === 'ladron') return 'Tratamiento: ladrón de órganos'
  if (card.tratamiento === 'trasplante') return 'Tratamiento: trasplante de órganos'
  return 'Tratamiento'
}

const puedeAfectarOrgan = (card: Card, organ: MesaOrgan): boolean => {
  if (card.tipo === 'virus' || card.tipo === 'medicina') {
    if (!card.organ) return false
    if (card.organ === 'multiorgano') return true
    if (organ.kind === 'multiorgano') return true
    return card.organ === organ.kind
  }
  if (card.tipo === 'tratamiento') {
    return card.tratamiento === 'ladron' || card.tratamiento === 'trasplante'
  }
  return false
}

const aplicarVirusOMedicina = (card: Card, organ: MesaOrgan): MesaOrgan | null => {
  if (card.tipo === 'virus') {
    if (organ.medCount > 0) {
      return { ...organ, medCount: organ.medCount - 1 }
    }
    const nuevoVirus = organ.virusCount + 1
    if (nuevoVirus >= 2) {
      return null
    }
    return { ...organ, virusCount: nuevoVirus }
  }

  if (card.tipo === 'medicina') {
    if (organ.virusCount > 0) {
      return { ...organ, virusCount: organ.virusCount - 1 }
    }
    const nuevaMed = Math.min(2, organ.medCount + 1)
    return { ...organ, medCount: nuevaMed }
  }

  return organ
}

const createInitialState = (): GameState => {
  const mazo = shuffle(buildDeck())
  const jugadorDraw = robar(mazo, 3)
  const iaDraw = robar(jugadorDraw.nuevoMazo, 3)

  return {
    mesaOrganos: [],
    jugadorMano: jugadorDraw.cartas,
    iaMano: iaDraw.cartas,
    mazo: iaDraw.nuevoMazo,
    descartes: [],
    turno: 'jugador',
    mensaje: 'Es tu turno. Juega o descarta una carta. Siempre debes tener 3 cartas.',
  }
}

export const Game: React.FC = () => {
  const [state, setState] = useState<GameState>(() => createInitialState())
  const [seleccionada, setSeleccionada] = useState<Card | null>(null)

  const organosJugador = useMemo(
    () => state.mesaOrganos.filter((o) => o.owner === 'jugador'),
    [state.mesaOrganos],
  )
  const organosIA = useMemo(
    () => state.mesaOrganos.filter((o) => o.owner === 'ia'),
    [state.mesaOrganos],
  )

  const resetGame = () => {
    setSeleccionada(null)
    setState(createInitialState())
  }

  const robarHastaTres = (estado: GameState, owner: Owner): GameState => {
    const mano = owner === 'jugador' ? estado.jugadorMano : estado.iaMano
    if (mano.length >= 3 || estado.mazo.length === 0) return estado
    const faltan = Math.min(3 - mano.length, estado.mazo.length)
    const draw = robar(estado.mazo, faltan)
    if (owner === 'jugador') {
      return {
        ...estado,
        jugadorMano: [...mano, ...draw.cartas],
        mazo: draw.nuevoMazo,
      }
    }
    return {
      ...estado,
      iaMano: [...mano, ...draw.cartas],
      mazo: draw.nuevoMazo,
    }
  }

  const terminarTurnoConCheck = (estado: GameState): void => {
    const ganador = checkWinner(estado.mesaOrganos)
    if (ganador) {
      setState({
        ...estado,
        ganador,
        mensaje:
          ganador === 'jugador'
            ? '¡Has ganado! Tienes 4 órganos sanos.'
            : 'La IA ha ganado. Ha reunido 4 órganos sanos.',
      })
      return
    }

    if (estado.turno === 'jugador') {
      const despuesJugador = { ...estado, turno: 'ia' }
      setState(despuesJugador)
      setTimeout(() => {
        turnoIA(despuesJugador)
      }, 400)
    } else {
      setState({ ...estado, turno: 'jugador', mensaje: 'Tu turno. Juega o descarta una carta.' })
    }
  }

  const turnoIA = (estado: GameState): void => {
    if (estado.ganador) return

    let actual = robarHastaTres(estado, 'ia')
    let carta: Card | undefined

    const tieneHuecoOrgano =
      contarOrganosSaludables(actual.mesaOrganos, 'ia') +
        actual.mesaOrganos.filter((o) => o.owner === 'ia').length <
      4

    carta = actual.iaMano.find((c) => c.tipo === 'organo' && tieneHuecoOrgano)
    if (!carta) {
      const infectables = actual.mesaOrganos.filter(
        (o) => o.owner === 'jugador' && o.virusCount === 0,
      )
      if (infectables.length > 0) {
        carta = actual.iaMano.find(
          (c) => c.tipo === 'virus' && infectables.some((o) => puedeAfectarOrgan(c, o)),
        )
      }
    }
    if (!carta) {
      const propiosInfectados = actual.mesaOrganos.filter(
        (o) => o.owner === 'ia' && o.virusCount > 0,
      )
      if (propiosInfectados.length > 0) {
        carta = actual.iaMano.find(
          (c) => c.tipo === 'medicina' && propiosInfectados.some((o) => puedeAfectarOrgan(c, o)),
        )
      }
    }
    if (!carta && actual.iaMano.length > 0) {
      carta = actual.iaMano[0]
    }
    if (!carta) {
      terminarTurnoConCheck(actual)
      return
    }

    if (carta.tipo === 'organo') {
      const tieneMismo =
        actual.mesaOrganos.filter(
          (o) => o.owner === 'ia' && o.kind === (carta?.organ ?? 'cerebro'),
        ).length > 0
      if (tieneMismo && carta.organ !== 'multiorgano') {
        actual = {
          ...actual,
          iaMano: actual.iaMano.filter((c) => c.id !== carta!.id),
          descartes: [...actual.descartes, carta],
          mensaje: 'La IA ha descartado una carta.',
        }
      } else if (
        actual.mesaOrganos.filter((o) => o.owner === 'ia').length < 4 &&
        carta.organ
      ) {
        const nuevoOrg: MesaOrgan = {
          id: `mesa-${carta.id}`,
          kind: carta.organ,
          owner: 'ia',
          virusCount: 0,
          medCount: 0,
        }
        actual = {
          ...actual,
          mesaOrganos: [...actual.mesaOrganos, nuevoOrg],
          iaMano: actual.iaMano.filter((c) => c.id !== carta!.id),
          descartes: [...actual.descartes, carta],
          mensaje: 'La IA ha jugado un órgano.',
        }
      }
    } else if (carta.tipo === 'virus') {
      const objetivos = actual.mesaOrganos.filter(
        (o) => o.owner === 'jugador' && puedeAfectarOrgan(carta!, o),
      )
      if (objetivos.length > 0) {
        const objetivo = objetivos[Math.floor(Math.random() * objetivos.length)]
        const actualizados: MesaOrgan[] = []
        actual.mesaOrganos.forEach((o) => {
          if (o.id === objetivo.id) {
            const nuevo = aplicarVirusOMedicina(carta!, o)
            if (nuevo) actualizados.push(nuevo)
          } else {
            actualizados.push(o)
          }
        })
        actual = {
          ...actual,
          mesaOrganos: actualizados,
          iaMano: actual.iaMano.filter((c) => c.id !== carta!.id),
          descartes: [...actual.descartes, carta],
          mensaje: 'La IA ha jugado un virus sobre uno de tus órganos.',
        }
      }
    } else if (carta.tipo === 'medicina') {
      const objetivos = actual.mesaOrganos.filter(
        (o) => o.owner === 'ia' && puedeAfectarOrgan(carta!, o),
      )
      if (objetivos.length > 0) {
        const objetivo = objetivos[Math.floor(Math.random() * objetivos.length)]
        const actualizados: MesaOrgan[] = []
        actual.mesaOrganos.forEach((o) => {
          if (o.id === objetivo.id) {
            const nuevo = aplicarVirusOMedicina(carta!, o)
            if (nuevo) actualizados.push(nuevo)
          } else {
            actualizados.push(o)
          }
        })
        actual = {
          ...actual,
          mesaOrganos: actualizados,
          iaMano: actual.iaMano.filter((c) => c.id !== carta!.id),
          descartes: [...actual.descartes, carta],
          mensaje: 'La IA se ha tratado un órgano con medicina.',
        }
      }
    }

    if (actual.iaMano.includes(carta)) {
      actual = {
        ...actual,
        iaMano: actual.iaMano.filter((c) => c.id !== carta!.id),
        descartes: [...actual.descartes, carta],
        mensaje: 'La IA ha descartado una carta.',
      }
    }

    actual = robarHastaTres(actual, 'ia')
    terminarTurnoConCheck(actual)
  }

  const onSelectCard = (card: Card) => {
    if (state.turno !== 'jugador' || state.ganador) return
    setSeleccionada((prev) => (prev?.id === card.id ? null : card))
    setState((prev) => ({
      ...prev,
      mensaje:
        card.tipo === 'organo'
          ? 'Elige colocar el órgano en tu cuerpo.'
          : 'Elige el órgano objetivo o descarta la carta.',
    }))
  }

  const onPlaceOrganJugador = () => {
    if (!seleccionada || state.turno !== 'jugador' || state.ganador) return
    if (seleccionada.tipo !== 'organo' || !seleccionada.organ) return

    const propios = state.mesaOrganos.filter((o) => o.owner === 'jugador')
    if (propios.length >= 4) {
      setState((prev) => ({
        ...prev,
        mensaje: 'Ya tienes 4 órganos. No puedes jugar más.',
      }))
      return
    }

    const tieneMismo =
      propios.filter((o) => o.kind === seleccionada.organ).length > 0 &&
      seleccionada.organ !== 'multiorgano'
    if (tieneMismo) {
      setState((prev) => ({
        ...prev,
        mensaje: 'No puedes tener dos órganos del mismo tipo (salvo el multicolor).',
      }))
      return
    }

    const nuevoOrg: MesaOrgan = {
      id: `mesa-${seleccionada.id}`,
      kind: seleccionada.organ,
      owner: 'jugador',
      virusCount: 0,
      medCount: 0,
    }

    let nuevoEstado: GameState = {
      ...state,
      mesaOrganos: [...state.mesaOrganos, nuevoOrg],
      jugadorMano: state.jugadorMano.filter((c) => c.id !== seleccionada.id),
      descartes: [...state.descartes, seleccionada],
      mensaje: 'Has jugado un órgano. Robas hasta tener 3 cartas.',
    }

    setSeleccionada(null)
    nuevoEstado = robarHastaTres(nuevoEstado, 'jugador')
    terminarTurnoConCheck(nuevoEstado)
  }

  const onPlayOnOrgan = (target: MesaOrgan) => {
    if (!seleccionada || state.turno !== 'jugador' || state.ganador) return
    if (!puedeAfectarOrgan(seleccionada, target)) {
      setState((prev) => ({
        ...prev,
        mensaje: 'Esa carta no puede usarse sobre ese órgano.',
      }))
      return
    }

    let nuevoEstado = state

    if (seleccionada.tipo === 'virus' || seleccionada.tipo === 'medicina') {
      const actualizados: MesaOrgan[] = []
      nuevoEstado.mesaOrganos.forEach((o) => {
        if (o.id === target.id) {
          const nuevo = aplicarVirusOMedicina(seleccionada, o)
          if (nuevo) actualizados.push(nuevo)
        } else {
          actualizados.push(o)
        }
      })
      nuevoEstado = {
        ...nuevoEstado,
        mesaOrganos: actualizados,
        jugadorMano: nuevoEstado.jugadorMano.filter((c) => c.id !== seleccionada!.id),
        descartes: [...nuevoEstado.descartes, seleccionada],
        mensaje:
          seleccionada.tipo === 'virus'
            ? 'Has jugado un virus. Robas hasta tener 3 cartas.'
            : 'Has jugado una medicina. Robas hasta tener 3 cartas.',
      }
    } else if (seleccionada.tipo === 'tratamiento') {
      if (seleccionada.tratamiento === 'ladron' && target.owner === 'ia') {
        const robado: MesaOrgan = { ...target, owner: 'jugador' }
        nuevoEstado = {
          ...nuevoEstado,
          mesaOrganos: nuevoEstado.mesaOrganos.map((o) => (o.id === target.id ? robado : o)),
          jugadorMano: nuevoEstado.jugadorMano.filter((c) => c.id !== seleccionada!.id),
          descartes: [...nuevoEstado.descartes, seleccionada],
          mensaje: 'Has robado un órgano al rival. Robas hasta tener 3 cartas.',
        }
      } else if (seleccionada.tratamiento === 'trasplante') {
        const propios = nuevoEstado.mesaOrganos.filter((o) => o.owner === 'jugador')
        if (propios.length === 0) {
          setState((prev) => ({
            ...prev,
            mensaje: 'No tienes órganos para trasplantar.',
          }))
          return
        }
        const propio = propios[0]
        const otros = nuevoEstado.mesaOrganos.map((o) => {
          if (o.id === propio.id) return { ...o, owner: target.owner }
          if (o.id === target.id) return { ...o, owner: 'jugador' }
          return o
        })
        nuevoEstado = {
          ...nuevoEstado,
          mesaOrganos: otros,
          jugadorMano: nuevoEstado.jugadorMano.filter((c) => c.id !== seleccionada!.id),
          descartes: [...nuevoEstado.descartes, seleccionada],
          mensaje: 'Has realizado un trasplante de órganos. Robas hasta tener 3 cartas.',
        }
      } else {
        setState((prev) => ({
          ...prev,
          mensaje: 'Ese tratamiento no puede usarse así.',
        }))
        return
      }
    } else {
      return
    }

    setSeleccionada(null)
    nuevoEstado = robarHastaTres(nuevoEstado, 'jugador')
    terminarTurnoConCheck(nuevoEstado)
  }

  const onDiscard = (card: Card) => {
    if (state.turno !== 'jugador' || state.ganador) return

    let nuevoEstado: GameState = {
      ...state,
      jugadorMano: state.jugadorMano.filter((c) => c.id !== card.id),
      descartes: [...state.descartes, card],
      mensaje: 'Has descartado una carta. Robas hasta tener 3 cartas.',
    }

    setSeleccionada(null)
    nuevoEstado = robarHastaTres(nuevoEstado, 'jugador')
    terminarTurnoConCheck(nuevoEstado)
  }

  return (
    <div className="page">
      <div className="game-shell">
        <header className="game-header">
          <div>
            <h1>Virus Cards</h1>
            <p>
              Reparte el mazo, juega y descarta siguiendo las reglas de Virus. Gana quien reúna 4
              órganos sanos diferentes.
            </p>
          </div>
          <div className="game-header__right">
            <button type="button" className="button button--secondary" onClick={resetGame}>
              Reiniciar partida
            </button>
            <div className="turn-indicator">
              <span className={state.turno === 'jugador' ? 'pill pill--active' : 'pill'}>
                Tu turno
              </span>
              <span className={state.turno === 'ia' ? 'pill pill--active pill--danger' : 'pill'}>
                Turno IA
              </span>
            </div>
          </div>
        </header>

        <main className="game-layout">
          <section className="board">
            <div className="board-column">
              <h2>Órganos IA</h2>
              <div className="organ-grid">
                {organosIA.map((organ) => (
                  <button
                    key={organ.id}
                    type="button"
                    className={getOrganClassName(organ)}
                    disabled={
                      !seleccionada ||
                      state.turno !== 'jugador' ||
                      !!state.ganador ||
                      seleccionada.tipo === 'organo'
                    }
                    onClick={() => onPlayOnOrgan(organ)}
                  >
                    <span className="organ__title">{getOrganName(organ.kind)}</span>
                    <span className="organ__owner">IA</span>
                    <span className="organ__status">{describeMesaEstado(organ)}</span>
                  </button>
                ))}
                {organosIA.length === 0 && (
                  <p className="muted">La IA aún no tiene órganos en juego.</p>
                )}
              </div>
            </div>

            <div className="board-column">
              <h2>Tus órganos</h2>
              <div className="organ-grid">
                {organosJugador.map((organ) => (
                  <button
                    key={organ.id}
                    type="button"
                    className={getOrganClassName(organ)}
                    disabled={
                      !seleccionada ||
                      state.turno !== 'jugador' ||
                      !!state.ganador ||
                      seleccionada.tipo === 'organo'
                    }
                    onClick={() => onPlayOnOrgan(organ)}
                  >
                    <span className="organ__title">{getOrganName(organ.kind)}</span>
                    <span className="organ__owner">Tú</span>
                    <span className="organ__status">{describeMesaEstado(organ)}</span>
                  </button>
                ))}
                {organosJugador.length === 0 && (
                  <p className="muted">No tienes órganos en juego. Juega cartas de órgano.</p>
                )}
              </div>
              {seleccionada &&
                seleccionada.tipo === 'organo' &&
                state.turno === 'jugador' &&
                !state.ganador && (
                  <button
                    type="button"
                    className="button button--primary"
                    style={{ marginTop: 8 }}
                    onClick={onPlaceOrganJugador}
                  >
                    Colocar este órgano en tu cuerpo
                  </button>
                )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-section">
              <h2>Tu mano (3 cartas)</h2>
              <div className="hand">
                {state.jugadorMano.map((card) => {
                  const selected = seleccionada?.id === card.id
                  return (
                    <div key={card.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <button
                        type="button"
                        className={`card ${selected ? 'card--selected' : ''}`}
                        disabled={state.turno !== 'jugador' || !!state.ganador}
                        onClick={() => onSelectCard(card)}
                      >
                        <span
                          className={`card__badge card__badge--${
                            card.tipo === 'organo'
                              ? 'cura'
                              : card.tipo === 'virus'
                                ? 'virus'
                                : card.tipo === 'medicina'
                                  ? 'cura'
                                  : 'escudo'
                          }`}
                        >
                          {card.tipo.toUpperCase()}
                        </span>
                        <span className="card__text">{describeCard(card)}</span>
                      </button>
                      <button
                        type="button"
                        className="button button--secondary"
                        style={{ fontSize: 11, padding: '3px 8px' }}
                        disabled={state.turno !== 'jugador' || !!state.ganador}
                        onClick={() => onDiscard(card)}
                      >
                        Descartar
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="panel-section panel-section--status">
              <h2>Estado</h2>
              <p className="status-text">{state.mensaje}</p>
              <div className="status-meta">
                <span>Mazo: {state.mazo.length} cartas</span>
                <span>Descartes: {state.descartes.length}</span>
              </div>
              {state.ganador && (
                <button type="button" className="button button--primary" onClick={resetGame}>
                  Jugar de nuevo
                </button>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

