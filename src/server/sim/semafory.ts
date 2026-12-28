import type {Signal, Train} from '../types.ts'
import type {SignalInfo} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'

export const signalInfo = ({x, y, dir, owner, red}: Signal): SignalInfo => ({x, y, dir, owner, red})

/** Co takt: który odcinek jest zajęty, a który semafor świeci na czerwono */
export function stepSignals(_g: Game): void {}

/** Zapomina wszystko, co pociąg sobie zarezerwował */
export function releaseTrack(_g: Game, _t: Train): void {}
