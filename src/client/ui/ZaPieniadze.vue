<script setup lang="ts">
/** Zielony bilet: jedyny przycisk, po którym płaci się prawdziwymi pieniędzmi, a nie złotówkami z gry */
defineProps<{opis: string; cena: string; /** Za co ta cena, na przykład „za miesiąc” */ za?: string | undefined; disabled?: boolean}>()
</script>

<template>
  <button type="button" class="za-pieniadze" :disabled="disabled">
    <span>{{ opis }}</span>
    <b class="liczba">{{ cena }}<small v-if="za">{{ za }}</small></b>
  </button>
</template>

<style scoped>
.za-pieniadze {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 60px;
  margin-bottom: 4px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--zielen);
  color: #fff;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.35),
    0 4px 0 var(--zielen-c);
  font: 760 25px/1 var(--napis);
  text-align: left;
  text-shadow: 0 1px 0 rgb(9 40 24 / 0.55);
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.1s,
    filter 0.12s;
}

span {
  display: flex;
  flex: 1;
  align-items: center;
  padding: 8px 16px;
}

b {
  display: grid;
  flex: none;
  place-items: center;
  min-width: 118px;
  padding: 8px 16px;
  border-left: 2px dashed rgb(255 255 255 / 0.6);
  font-size: 29px;
  white-space: nowrap;
}

small {
  font-size: 16px;
}

.za-pieniadze:hover:not(:disabled) {
  filter: brightness(1.06);
  translate: 0 -1px;
}

.za-pieniadze:active:not(:disabled) {
  translate: 0 4px;
  box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.35);
  transition-duration: 0.05s;
}

.za-pieniadze:disabled {
  background: var(--linia);
  color: var(--szary);
  box-shadow: 0 4px 0 #b3a88e;
  text-shadow: none;
}
</style>
