<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {przelaczOplaty} from '../podroz.ts'
import {profile} from '../profile.ts'
import Przelacznik from './Przelacznik.vue'
</script>

<template>
  <Przelacznik class="oplaty" :wlaczony="profile.bezOplat" :title="tr('Tylko własne pojazdy, bo za cudze płacisz')" @zmien="przelaczOplaty">
    {{ tr('Unikaj opłat') }}
  </Przelacznik>
</template>

<style scoped>
.oplaty {
  min-height: 44px;
  padding-block: 2px;
  color: inherit;
}
</style>
