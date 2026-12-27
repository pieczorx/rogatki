<script setup lang="ts">
import {onBeforeUnmount, ref} from 'vue'
import {cleanName, NAME_LENGTH} from '../../../shared/characters.ts'
import type {Face} from '../../art/types.ts'
import {sendProfile} from '../../net.ts'
import {profile} from '../../profile.ts'
import {openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Postac from '../Postac.vue'
import Szafa from '../Szafa.vue'
import {uklad} from '../uklad.ts'

const mina = ref<Face>('idle')
const przed = JSON.stringify([profile.name, profile.look])
const imie = ref(profile.name)

// Zmiany widać od razu, więc zamknięcie panelu też jest zapisem
onBeforeUnmount(() => {
  profile.name = cleanName(imie.value, profile.name)
  if (JSON.stringify([profile.name, profile.look]) !== przed) sendProfile()
})
</script>

<template>
  <Arkusz tytul="Postać" class="wyglad">
    <template #gora>
      <div class="lustro">
        <Postac v-if="!uklad.lezy" :look="profile.look" :mina="mina" :portret="uklad.ciasno" />
        <label
          >Imię <input v-model="imie" class="pole" :maxlength="NAME_LENGTH" autocomplete="nickname" spellcheck="false" enterkeyhint="done"
        /></label>
      </div>
    </template>
    <Szafa @zmiana="mina = 'happy'" />
    <template #dol>
      <button type="button" class="guzik pelny" @click="openPanel(null)">Gotowe</button>
    </template>
  </Arkusz>
</template>

<style scoped>
.lustro {
  display: flex;
  flex: none;
  align-items: center;
  gap: 16px;
  padding: 14px 16px 10px;
  background: var(--zolty);
}

.lustro .postac {
  width: 126px;
  height: 190px;
}

label {
  display: grid;
  flex: 1;
  gap: 6px;
  min-width: 0;
  font: 700 20px/1 var(--napis);
}

.pole {
  font-size: 26px;
}

.guzik {
  width: 100%;
  min-height: 50px;
  font-size: 23px;
}

.ciasno .lustro {
  padding: 8px 16px;
}

.ciasno .lustro .postac {
  width: 70px;
  height: 70px;
}
</style>
