<script setup lang="ts">
/** Włącz albo wyłącz: cały wiersz jest jednym przyciskiem, a pod napisem mieści się jedno zdanie, co z tego wynika */
defineProps<{wlaczony: boolean; opis?: string}>()
defineEmits<{zmien: [wlaczony: boolean]}>()
</script>

<template>
  <button type="button" role="switch" class="przelacznik" :aria-checked="wlaczony" @click="$emit('zmien', !wlaczony)">
    <span
      ><strong><slot /></strong><small v-if="opis">{{ opis }}</small></span
    >
    <i aria-hidden="true" />
  </button>
</template>

<style scoped>
.przelacznik {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 52px;
  padding: 6px 2px;
  border: 0;
  background: none;
  text-align: left;
}

span {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
}

strong {
  font: 740 21px/1.05 var(--napis);
}

small {
  color: var(--szary);
  font: 500 15px/1.25 var(--tekst);
}

i {
  position: relative;
  flex: none;
  width: 58px;
  height: 32px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #b3bac8;
  box-shadow: inset 0 3px 0 rgb(0 0 0 / 0.16);
  transition: background 0.15s;
}

i::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 25px;
  height: 23px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 rgb(0 0 0 / 0.2);
  transition: translate 0.3s var(--sprezyna);
}

[aria-checked='true'] i {
  background: var(--zielen);
}

[aria-checked='true'] i::after {
  translate: 27px;
}
</style>
