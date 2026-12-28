<script setup lang="ts">
import { computed } from 'vue';
import { Moon, Sun } from 'lucide-vue-next';
import { useTheme } from '../composables/useTheme';

interface Props {
  variant?: 'header' | 'floating';
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'header',
});

const { isDark, isLight, toggleTheme } = useTheme();

const buttonLabel = computed(() =>
  isDark.value ? 'تغییر به تم روشن' : 'تغییر به تم تیره',
);
</script>

<template>
  <button
    type="button"
    :class="[
      'w-9 h-9 rounded-xl bg-surface border border-line-strong/60 text-fg-secondary hover:text-fg-primary hover:bg-surface-hover flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus active:scale-95',
      props.variant === 'floating' ? 'shadow-arcade-card' : '',
    ]"
    :title="buttonLabel"
    :aria-label="buttonLabel"
    :aria-pressed="isLight"
    @click="toggleTheme"
  >
    <Transition
      mode="out-in"
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-75 -rotate-45"
      enter-to-class="opacity-100 scale-100 rotate-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100 rotate-0"
      leave-to-class="opacity-0 scale-75 rotate-45"
    >
      <Moon v-if="isDark" key="moon" class="w-4 h-4" />
      <Sun v-else key="sun" class="w-4 h-4" />
    </Transition>
  </button>
</template>
