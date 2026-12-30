<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { LogIn, Lock, User, RefreshCw, AlertCircle, Eye, EyeOff } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import { getSavedPassword, isAndroidApp, offerPasswordSave } from '../services/nativeAuth';
import ThemeSelector from '../components/ThemeSelector.vue';
import brandImage from '../assets/images/owl-brand.png';

const router = useRouter();
const authStore = useAuthStore();

const nationalId = ref('');
const password = ref('');
const passwordVisible = ref(false);
const rememberMe = ref(false);
const errorMessage = ref<string | null>(null);
const passwordSaveMessage = ref<string | null>(null);
const loading = ref(false);
let passwordLookupStarted = false;

async function offerSavedPasswordOnFocus() {
  if (!isAndroidApp() || passwordLookupStarted) return;
  passwordLookupStarted = true;

  try {
    const credential = await getSavedPassword();
    if (credential) {
      nationalId.value = credential.username;
      password.value = credential.password;
    }
  } catch (error) {
    console.error('Android password-manager retrieval flow failed:', error);
  }
}

async function handleLogin() {
  errorMessage.value = null;
  passwordSaveMessage.value = null;

  if (!nationalId.value.trim() || nationalId.value.trim().length !== 10) {
    errorMessage.value = 'کد ملی باید دقیقاً ۱۰ رقم باشد.';
    return;
  }

  if (!password.value) {
    errorMessage.value = 'لطفاً رمز عبور را وارد کنید.';
    return;
  }

  loading.value = true;
  try {
    const res = await authStore.login(nationalId.value.trim(), password.value, rememberMe.value);
    if (res.success) {
      if (isAndroidApp()) {
        try {
          await offerPasswordSave(nationalId.value.trim(), password.value);
        } catch (error) {
          console.error('Android password-manager save flow failed:', error);
          passwordSaveMessage.value = 'ورود انجام شد، اما ذخیره رمز در مدیر گذرواژه انجام نشد.';
          return;
        }
      }
      router.push('/');
    } else {
      errorMessage.value = res.message || 'ورود ناموفق بود';
    }
  } finally {
    loading.value = false;
  }
}

function continueAfterPasswordSaveFailure() {
  router.push('/');
}
</script>

<template>
  <div
    class="relative min-h-screen flex flex-col justify-start items-center px-5 mt-2 max-w-sm mx-auto"
    style="padding-top: calc(0.5rem + var(--safe-top)); padding-bottom: calc(2rem + var(--safe-bottom))"
  >
    <!-- Discrete theme switcher on login -->
    <div class="absolute left-4 z-10" style="top: calc(0.5rem + var(--safe-top))">
      <ThemeSelector variant="floating" />
    </div>

    <!-- Top Brand & Welcome -->
    <div class="text-center mb-4 w-full">
      <div
        class="w-full max-w-[280px] mx-auto flex items-center justify-center rounded-full"
        style="background: var(--brand-stage-bg)"
      >
        <img :src="brandImage" alt="نوین من" class="w-full h-auto object-contain" />
      </div>
      <div class="mt-3 space-y-0.5">
        <!-- App Name — big, bright, spaced out -->
        <h1 class="text-3xl font-black text-fg-primary tracking-widest">
          نوین من
        </h1>

        <!-- App Description — smaller, muted, comfortable spacing -->
        <p class="text-sm font-semibold text-fg-muted tracking-wide pt-1">
          سامانه هوشمند پاداش دانش‌آموزی
        </p>

        <!-- Organization Name — accent color, subtle separator feel -->
        <p class="text-xs font-medium tracking-wider pt-2" style="color: var(--brand-text-muted)">
          مجموعه مدارس ناصر نوین
        </p>
      </div>
      <p class="text-xs text-fg-muted mt-6 pt-3">
        ورود به پنل دانش‌آموز با کد ملی و رمز عبور
      </p>
    </div>

    <!-- Login Card -->
    <form
      class="w-full bg-card rounded-3xl p-6 arcade-border-primary shadow-arcade-primary space-y-4"
      @submit.prevent="handleLogin"
    >
      <div>
        <label class="block text-xs font-bold text-fg-secondary mb-1.5">کد ملی (۱۰ رقم):</label>
        <div class="relative">
          <input
            v-model="nationalId"
            type="text"
            maxlength="10"
            name="username"
            autocomplete="username"
            inputmode="numeric"
            placeholder="مثال: ۱۲۳۴۵۶۷۸۹۰"
            class="w-full bg-surface-well border border-line-control rounded-2xl pr-10 pl-4 py-3 text-xs text-fg-primary placeholder:text-fg-subtle focus:outline-none focus:border-line-focus focus:shadow-[var(--focus-ring)] transition-all font-sans"
            @focus="offerSavedPasswordOnFocus"
          />
          <User class="w-4 h-4 text-fg-muted absolute right-3.5 top-3.5" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-fg-secondary mb-1.5">رمز عبور:</label>
        <div class="relative">
          <input
            v-model="password"
            :type="passwordVisible ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            placeholder="رمز عبور حساب کاربری"
            class="w-full bg-surface-well border border-line-control rounded-2xl pr-10 pl-11 py-3 text-xs text-fg-primary placeholder:text-fg-subtle focus:outline-none focus:border-line-focus focus:shadow-[var(--focus-ring)] transition-all"
            @focus="offerSavedPasswordOnFocus"
          />
          <Lock class="w-4 h-4 text-fg-muted absolute right-3.5 top-3.5" />
          <button
            type="button"
            :aria-label="passwordVisible ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'"
            :aria-pressed="passwordVisible"
            class="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-fg-muted hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
            @click="passwordVisible = !passwordVisible"
          >
            <EyeOff v-if="passwordVisible" aria-hidden="true" class="w-4 h-4" />
            <Eye v-else aria-hidden="true" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <label class="flex items-center gap-2 text-xs font-semibold text-fg-secondary cursor-pointer">
        <input v-model="rememberMe" type="checkbox" class="accent-brand" />
        <span>مرا به خاطر بسپار</span>
      </label>

      <!-- Error alert -->
      <div
        v-if="errorMessage"
        class="p-3 rounded-2xl border text-xs flex items-center gap-2"
        style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border); color: var(--status-danger-fg)"
      >
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ errorMessage }}</span>
      </div>

      <div
        v-if="passwordSaveMessage"
        class="p-3 rounded-2xl border text-xs"
        style="background-color: var(--status-warning-bg); border-color: var(--status-warning-border); color: var(--status-warning-fg-soft)"
      >
        <p>{{ passwordSaveMessage }}</p>
        <button type="button" class="mt-2 font-bold underline" @click="continueAfterPasswordSaveFailure">
          ادامه به سامانه
        </button>
      </div>

      <!-- Submit button -->
      <button
        :disabled="loading || !!passwordSaveMessage"
        class="w-full py-3.5 rounded-2xl bg-brand text-brand-on font-black text-xs shadow-btn-primary hover:bg-brand-hover disabled:opacity-50 active:translate-y-[1px] transition-all flex items-center justify-center gap-2 mt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        type="submit"
      >
        <RefreshCw v-if="loading" class="w-4 h-4 animate-spin" />
        <LogIn v-else class="w-4 h-4" />
        <span>{{ loading ? 'در حال ورود...' : 'ورود به سامانه' }}</span>
      </button>
    </form>

    <!-- Info note -->
    <p class="text-[11px] text-fg-subtle text-center mt-6">
      در صورت فراموشی رمز عبور یا مشکل در ورود، به مدیر مدرسه مراجعه کنید.
    </p>
  </div>
</template>
