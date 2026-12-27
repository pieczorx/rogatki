<script setup lang="ts">
import type {CrossingCategory} from '../../shared/protocol.ts'

/** Rysunek przejazdu danej kategorii: droga z boku, tor na wprost */
defineProps<{kategoria: CrossingCategory; tabliczka?: boolean}>()
</script>

<template>
  <svg viewBox="0 0 74 54" width="74" height="54" aria-hidden="true">
    <template v-if="kategoria === 'W'">
      <path fill="#5d6674" d="M0 22h74v8H0z" />
      <path fill="#8a8f98" d="M8 30h9v18H8zM57 30h9v18h-9zM0 17h74v5H0z" />
      <path fill="#d8322a" d="M27 7h20a3 3 0 0 1 3 3v7H24v-7a3 3 0 0 1 3-3z" />
      <path fill="#cfe8f1" d="M29 9.500h7V14h-7zM38 9.500h7V14h-7z" />
      <path fill="#14284b" d="M28 34h18v14H28z" />
      <path fill="#cfe8f1" d="M31 37h12v5H31z" />
    </template>
    <template v-else>
      <path fill="#5d6674" d="M0 46h74v8H0z" />
      <path fill="#1a1a1f" d="M33 44h2.500v10H33zM40 44h2.500v10H40z" />
      <!-- Krzyż św. Andrzeja stoi na każdym szczeblu -->
      <path fill="#8a8f98" d="M9 16h3v30H9z" />
      <g stroke-width="5" stroke-linecap="butt">
        <path stroke="#d8322a" d="M1 6l19 12M20 6L1 18" />
        <path stroke="#fff" stroke-width="2.200" d="M3.500 7.600l14 8.800M17.500 7.600l-14 8.800" />
      </g>
      <g v-if="kategoria !== 'D'">
        <path fill="#1a1a1f" d="M3 22h15v8H3z" />
        <circle cx="7" cy="26" r="2.700" fill="#ff5b4d" />
        <circle cx="14" cy="26" r="2.700" fill="#6d1914" />
      </g>
      <g v-if="kategoria === 'B' || kategoria === 'A'">
        <path fill="#39404d" d="M22 28h6v18h-6z" />
        <path fill="#f7f5ee" stroke="#39404d" d="M22 32h22v5H22z" />
        <path fill="#d8322a" d="M27 32.500h5v4h-5zM37 32.500h5v4h-5z" />
      </g>
      <g v-if="kategoria === 'A'">
        <path fill="#39404d" d="M66 28h6v18h-6z" />
        <path fill="#f7f5ee" stroke="#39404d" d="M46 32h26v5H46z" />
        <path fill="#d8322a" d="M50 32.500h5v4h-5zM60 32.500h5v4h-5z" />
        <path fill="#e9b872" d="M50 12h20v14H50z" />
        <path fill="#b8452f" d="M47 12l13-8 13 8z" />
        <path fill="#14284b" d="M55 15h6v7h-6z" />
      </g>
      <g v-if="tabliczka" transform="rotate(-4 34 24)">
        <path fill="#f6c915" stroke="#1a1a1f" stroke-width="1.500" d="M24 17h20v11H24z" />
        <path stroke="#1a1a1f" stroke-width="1.800" d="M27 20.500h14M27 24.500h14" />
      </g>
    </template>
  </svg>
</template>
