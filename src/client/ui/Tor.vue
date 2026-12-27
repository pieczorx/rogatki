<script setup lang="ts">
import {computed} from 'vue'

/** Postęp jako tor w budowie: ułożone podkłady to zrobione, blade to te, które zostały, a wagonik stoi na końcu szyn. */
const props = defineProps<{ile: number; z: number; opis: string}>()

const podklady = computed(() => Math.max(6, Math.min(24, Math.round(props.z))))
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
    <b />
  </div>
</template>

<style scoped>
.tor {
  --kolor: var(--druk);
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 18px;
  padding: 0 3px;
}

i {
  flex: none;
  width: 5px;
  height: 16px;
  border: 1.5px solid var(--kolor);
  border-radius: 1px;
  opacity: 0.38;
}

i.lezy {
  background: var(--kolor);
  opacity: 1;
}

/* Szyny dochodzą tam, gdzie postęp */
.tor::before {
  position: absolute;
  inset: 4px auto 4px 0;
  width: calc(var(--czesc) * 100%);
  border-block: 2.5px solid var(--kolor);
  content: '';
  transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

b {
  position: absolute;
  top: 0;
  left: clamp(0px, calc(var(--czesc) * 100% - 13px), calc(100% - 26px));
  width: 26px;
  height: 18px;
  border: 2px solid #fff;
  border-radius: 4px;
  background: linear-gradient(90deg, #0000 5px, #fff 0 9px, #0000 0 13px, #fff 0 17px, #0000 0) 0 3px / 100% 4px no-repeat var(--czerwien);
  box-shadow: 0 0 0 1.5px var(--druk);
  transition: left 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}
</style>
