<script setup lang="ts">
import {computed} from 'vue'

/** Postęp jako tor w budowie: ułożone podkłady to zrobione, blade to te, które zostały, a wagonik stoi na końcu szyn. */
const props = defineProps<{ile: number; z: number; opis: string}>()

const podklady = computed(() => Math.max(8, Math.min(24, Math.round(props.z))))
const czesc = computed(() => (props.z > 0 ? Math.min(1, Math.max(0, props.ile / props.z)) : 1))
const lezy = computed(() => Math.floor(czesc.value * podklady.value + 1e-6))
</script>

<template>
  <div
    class="tor"
    role="progressbar"
    aria-valuemin="0"
    :aria-valuemax="z"
    :aria-valuenow="Math.min(ile, z)"
    :aria-label="opis"
    :style="{'--czesc': czesc}"
  >
    <i v-for="n in podklady" :key="n" :class="{lezy: n <= lezy}" />
    <!-- Ten sam wagonik co na suwakach głośności -->
    <svg viewBox="0 0 34 24" aria-hidden="true">
      <path fill="#2a3040" d="M6 17h6v5H6zM22 17h6v5h-6z" />
      <path fill="#e2543c" d="M5 3h22l5 6v10H2V6z" />
      <path fill="#f17d66" d="M5 3h22l3 3.500H3.500z" />
      <path fill="#b13425" d="M2 14.500h30V19H2z" />
      <path fill="#d8eef7" d="M6 7.500h6v5H6zM14.500 7.500h6v5h-6zM23 7.500h4.500l2.500 3v2h-7z" />
      <path fill="#ffe08a" d="M29.500 15H32v2.500h-2.500z" />
    </svg>
  </div>
</template>

<style scoped>
.tor {
  --podklad: #a97a50;
  --szyna: #7d8899;
  --pusty: rgb(27 35 56 / 0.2);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 22px;
  padding: 0 3px;
}

i {
  flex: none;
  width: 6px;
  height: 15px;
  background: var(--pusty);
  transition: background 0.4s;
}

i.lezy {
  background: linear-gradient(90deg, var(--podklad) 55%, color-mix(in srgb, var(--podklad), #000 22%) 0);
}

/* Szyny dochodzą tam, gdzie postęp */
.tor::before {
  position: absolute;
  inset: 6px auto 6px 0;
  width: calc(var(--czesc) * 100%);
  border-block: 3px solid var(--szyna);
  content: '';
  transition: width 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}

svg {
  position: absolute;
  top: -1px;
  left: clamp(0px, calc(var(--czesc) * 100% - 17px), calc(100% - 34px));
  width: 34px;
  filter: drop-shadow(0 2px 1px rgb(9 18 38 / 0.35));
  transition: left 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* Na szkle i na granacie tory są jasne */
:is(.szklo, .tablica) .tor {
  --podklad: #d09c68;
  --szyna: #cfd8e6;
  --pusty: rgb(255 255 255 / 0.24);
}
</style>
