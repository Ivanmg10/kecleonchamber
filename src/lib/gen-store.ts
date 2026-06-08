let _disabledGens: number[] = []

export function setDisabledGens(gens: number[]) {
  _disabledGens = gens
}

export function getDisabledGens(): number[] {
  return _disabledGens
}
