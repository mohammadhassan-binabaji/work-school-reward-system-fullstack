<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import {
  Send,
  MessageSquare,
  Lock,
  RefreshCw,
  AlertCircle,
  XCircle,
  Coins,
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth';
import BottomSheet from '../components/BottomSheet.vue';
import {
  api,
  toPersianDigits,
  formatNovin,
  formatJalaliDateTime,
  type StudentTaskProposal,
  type TaskProposalMessage,
  type ProposalStatus,
} from '@student-reward/shared';

const authStore = useAuthStore();

// Proposals list state
const proposals = ref<StudentTaskProposal[]>([]);
const loading = ref(true);

// New Proposal Form State
const title = ref('');
const description = ref('');
const submitting = ref(false);
const submitError = ref<string | null>(null);
const submitSuccess = ref(false);

// Chat Bottom Sheet Modal State
const isChatOpen = ref(false);
const activeProposal = ref<StudentTaskProposal | null>(null);
const messages = ref<TaskProposalMessage[]>([]);
const loadingMessages = ref(false);
const newMessageText = ref('');
const sendingMessage = ref(false);
const messageError = ref<string | null>(null);

onMounted(async () => {
  await fetchProposals();
});

async function fetchProposals() {
  loading.value = true;
  try {
    const list = await api.get<StudentTaskProposal[]>('/proposals');
    proposals.value = list || [];
  } catch (e) {
    console.error('Failed to load proposals', e);
  } finally {
    loading.value = false;
  }
}

async function handleCreateProposal() {
  if (!title.value.trim() || !description.value.trim()) {
    submitError.value = 'لطفاً عنوان و متن درخواست خود را کامل کنید.';
    return;
  }

  submitting.value = true;
  submitError.value = null;

  try {
    await api.post('/proposals', {
      title: title.value.trim(),
      description: description.value.trim(),
    });

    submitSuccess.value = true;
    title.value = '';
    description.value = '';
    setTimeout(() => {
      submitSuccess.value = false;
      fetchProposals();
    }, 1200);
  } catch (err: any) {
    submitError.value = err.message || 'ثبت پیشنهاد با خطا مواجه شد';
  } finally {
    submitting.value = false;
  }
}

async function handleCancelProposal(p: StudentTaskProposal, event: Event) {
  event.stopPropagation();
  if (!confirm('آیا از لغو این فعالیت پیشنهادی اطمینان دارید؟')) return;

  try {
    await api.post(`/proposals/${p.id}/cancel`);
    await fetchProposals();
  } catch (err: any) {
    alert(err.message || 'لغو پیشنهاد با خطا مواجه شد');
  }
}

async function openChat(p: StudentTaskProposal) {
  activeProposal.value = p;
  isChatOpen.value = true;
  newMessageText.value = '';
  messageError.value = null;
  await fetchMessages(p.id);
}

async function fetchMessages(proposalId: string) {
  loadingMessages.value = true;
  try {
    const res = await api.get<TaskProposalMessage[]>(`/proposals/${proposalId}/messages`);
    messages.value = res || [];
  } catch (e) {
    console.error('Failed to fetch messages', e);
  } finally {
    loadingMessages.value = false;
  }
}

async function sendMessage() {
  if (!activeProposal.value || !newMessageText.value.trim()) return;

  sendingMessage.value = true;
  messageError.value = null;

  try {
    await api.post(`/proposals/${activeProposal.value.id}/messages`, {
      message: newMessageText.value.trim(),
    });
    newMessageText.value = '';
    await fetchMessages(activeProposal.value.id);
  } catch (err: any) {
    messageError.value = err.message || 'ارسال پیام با خطا مواجه شد';
  } finally {
    sendingMessage.value = false;
  }
}

const isChatActive = computed(() => {
  if (!activeProposal.value) return false;
  return (
    activeProposal.value.status === 'PENDING_TO_APPROVE' ||
    activeProposal.value.status === 'READY_TO_DO'
  );
});

function getStatusBadge(status: ProposalStatus): { text: string; style: Record<string, string> } {
  switch (status) {
    case 'PENDING_TO_APPROVE':
      return {
        text: 'در انتظار تایید',
        style: {
          backgroundColor: 'var(--status-warning-bg)',
          color: 'var(--status-warning-fg)',
          borderColor: 'var(--status-warning-border)',
        },
      };
    case 'READY_TO_DO':
      return {
        text: 'آماده اجرا',
        style: {
          backgroundColor: 'var(--status-info-bg)',
          color: 'var(--status-info-fg)',
          borderColor: 'var(--status-info-border)',
        },
      };
    case 'COMPLETED':
      return {
        text: 'تکمیل شده و نوین به حساب شما واریز شد',
        style: {
          backgroundColor: 'var(--status-success-bg)',
          color: 'var(--status-success-fg)',
          borderColor: 'var(--status-success-border)',
        },
      };
    case 'DECLINED':
      return {
        text: 'رد شده',
        style: {
          backgroundColor: 'var(--status-danger-bg)',
          color: 'var(--status-danger-fg)',
          borderColor: 'var(--status-danger-border)',
        },
      };
    case 'CANCELED':
    default:
      return {
        text: 'لغو شده',
        style: {
          backgroundColor: 'var(--status-neutral-bg)',
          color: 'var(--status-neutral-fg)',
          borderColor: 'var(--status-neutral-border)',
        },
      };
  }
}
</script>

<template>
  <div class="space-y-4 pb-24 pt-2">
    <!-- Informational Banner -->
    <div class="bg-card rounded-3xl p-5 neon-border-cyan relative overflow-hidden">
      <div class="space-y-1.5">
        <h2 class="text-base font-extrabold text-fg-primary flex items-center gap-2">
          <Send class="w-5 h-5 text-accent-cyan-text" />
          <span>پیشنهاد فعالیت داوطلبانه</span>
        </h2>
        <p class="text-xs text-fg-secondary leading-relaxed">
          ایده‌ها و فعالیت‌های داوطلبانه خود را ثبت کنید. پس از بررسی مدیر و تعیین نوین، می‌توانید آن را انجام داده و پاداش بگیرید.
        </p>
      </div>
    </div>

    <!-- New Proposal Form -->
    <div class="bg-card rounded-3xl p-5 arcade-border-primary space-y-3.5">
      <h3 class="text-xs font-bold text-fg-secondary">ثبت پیشنهاد جدید</h3>

      <div>
        <label class="block text-[11px] font-bold text-fg-muted mb-1">موضوع پیشنهاد:</label>
        <input
          v-model="title"
          type="text"
          placeholder="مثال: کمک به برگزاری مراسم آغازین، ارایٔه پیشنهاد برای مدرسه ای بهتر..."
          class="w-full bg-surface-well border border-line-control rounded-xl px-3.5 py-2.5 text-xs text-fg-primary placeholder:text-fg-subtle focus:outline-none focus:border-line-focus focus:shadow-[var(--focus-ring)] transition-all"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-fg-muted mb-1">درخواست و شرح فعالیت:</label>
        <textarea
          v-model="description"
          rows="3"
          placeholder="توضیح دهید چه کاری می‌خواهید انجام دهید و چه فایده‌ای دارد..."
          class="w-full bg-surface-well border border-line-control rounded-xl px-3.5 py-2.5 text-xs text-fg-primary placeholder:text-fg-subtle focus:outline-none focus:border-line-focus focus:shadow-[var(--focus-ring)] transition-all leading-relaxed"
        ></textarea>
      </div>

      <!-- Alerts -->
      <div
        v-if="submitError"
        class="p-2.5 rounded-xl border text-xs flex items-center gap-1.5"
        style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border); color: var(--status-danger-fg)"
      >
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ submitError }}</span>
      </div>

      <div
        v-if="submitSuccess"
        class="p-2.5 rounded-xl border text-xs text-center font-bold"
        style="background-color: var(--status-success-bg-strong); border-color: var(--status-success-border); color: var(--status-success-fg-soft)"
      >
        پیشنهاد شما با موفقیت ثبت شد!
      </div>

      <button
        :disabled="submitting || submitSuccess"
        class="w-full py-2.5 rounded-xl font-extrabold text-xs disabled:opacity-50 active:translate-y-[1px] transition-all flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
        style="background-color: var(--proposal-submit-bg); color: var(--proposal-submit-fg); box-shadow: var(--proposal-submit-shadow)"
        @click="handleCreateProposal"
      >
        <RefreshCw v-if="submitting" class="w-4 h-4 animate-spin" />
        <span>{{ submitting ? 'در حال ارسال...' : 'ارسال پیشنهاد فعالیت' }}</span>
      </button>
    </div>

    <!-- Section Heading -->
    <div class="px-1 pt-2">
      <h3 class="text-xs font-bold text-fg-muted">درخواست‌های ثبت‌شده شما</h3>
    </div>

    <!-- Proposals List -->
    <div v-if="loading" class="py-12 text-center text-fg-muted text-xs">
      در حال بارگذاری پیشنهادها...
    </div>

    <div v-else-if="proposals.length > 0" class="space-y-3">
      <div
        v-for="p in proposals"
        :key="p.id"
        class="bg-card rounded-3xl p-4 border border-line-subtle hover:border-line-strong shadow-arcade-card transition-all cursor-pointer relative"
        @click="openChat(p)"
      >
        <!-- Header row: Title (Right) and Assigned Points (Left) -->
        <div class="flex items-start justify-between gap-2">
          <div class="flex-1">
            <h4 class="text-sm font-extrabold text-fg-primary line-clamp-1">
              {{ p.title || 'فعالیت پیشنهادی' }}
            </h4>
            <span class="text-[10px] text-fg-muted block mt-0.5">
              {{ formatJalaliDateTime(p.createdAt) }}
            </span>
          </div>

          <!-- Points Badge if assigned -->
          <div
            v-if="p.assignedPointValue"
            class="border px-2.5 py-1 rounded-xl text-xs font-extrabold text-accent-gold-text flex items-center gap-1 shrink-0"
            style="background-color: var(--status-warning-bg); border-color: var(--status-warning-border)"
          >
            <Coins class="w-3.5 h-3.5 text-accent-gold-fill" />
            <span>{{ formatNovin(p.assignedPointValue) }}</span>
          </div>
        </div>

        <!-- Description (Truncated) -->
        <p class="text-xs text-fg-muted mt-2.5 line-clamp-2 leading-relaxed">
          {{ p.description }}
        </p>

        <!-- Decline Reason note if declined -->
        <div
          v-if="p.status === 'DECLINED' && p.declineReason"
          class="mt-2.5 p-2 rounded-xl border text-[11px]"
          style="background-color: var(--status-danger-bg); border-color: var(--status-danger-border); color: var(--status-danger-fg-soft)"
        >
          علت رد: {{ p.declineReason }}
        </div>

        <!-- Footer row: Status Badge & Chat affordance -->
        <div class="mt-3.5 pt-2.5 border-t border-line-subtle/80 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span
              class="text-[10px] font-bold px-2.5 py-1 rounded-full border"
              :style="getStatusBadge(p.status).style"
            >
              {{ getStatusBadge(p.status).text }}
            </span>

            <!-- Cancel Button strictly for READY_TO_DO -->
            <button
              v-if="p.status === 'READY_TO_DO'"
              class="text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-colors flex items-center gap-1 hover:brightness-[var(--brightness-hover)]"
              style="color: var(--status-danger-fg); border-color: var(--status-danger-border); background-color: var(--status-danger-bg)"
              @click="(e) => handleCancelProposal(p, e)"
            >
              <XCircle class="w-3 h-3" />
              <span>انصراف</span>
            </button>
          </div>

          <div class="flex items-center gap-1 text-fg-muted hover:text-fg-primary text-xs font-semibold shrink-0">
            <MessageSquare class="w-3.5 h-3.5 text-accent-cyan-text" />
            <span>گفتگو</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="py-12 text-center text-fg-subtle text-xs">
      شما تاکنون پیشنهادی ثبت نکرده‌اید.
    </div>

    <!-- Bottom Sheet: Messaging Modal -->
    <BottomSheet
      :is-open="isChatOpen"
      :title="activeProposal?.title || 'گفتگوی فعالیت پیشنهادی'"
      border-color="cyan"
      @close="isChatOpen = false"
    >
      <div class="flex flex-col h-full space-y-4">
        <!-- Proposal Summary Card (Immutable) -->
        <div class="p-3.5 rounded-2xl bg-surface border border-line-strong/80 space-y-2 shrink-0">
          <div class="flex items-center justify-between">
            <span
              v-if="activeProposal"
              class="text-[10px] font-bold px-2.5 py-0.5 rounded-full border"
              :style="getStatusBadge(activeProposal.status).style"
            >
              {{ getStatusBadge(activeProposal.status).text }}
            </span>

            <span v-if="activeProposal?.assignedPointValue" class="text-xs font-bold text-accent-gold-text">
              {{ formatNovin(activeProposal.assignedPointValue) }}
            </span>
          </div>

          <p class="text-xs text-fg-secondary leading-relaxed font-medium">
            {{ activeProposal?.description }}
          </p>
        </div>

        <!-- Chat Messages Thread -->
        <div class="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          <div v-if="loadingMessages" class="py-8 text-center text-fg-muted text-xs">
            در حال بارگذاری پیام‌ها...
          </div>

          <template v-else-if="messages.length > 0">
            <div
              v-for="msg in messages"
              :key="msg.id"
              :class="[
                'p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed border',
                msg.senderRole === 'STUDENT'
                  ? 'mr-auto rounded-br-none'
                  : 'ml-auto rounded-bl-none',
              ]"
              :style="
                msg.senderRole === 'STUDENT'
                  ? {
                      backgroundColor: 'var(--chat-student-bg)',
                      color: 'var(--chat-student-fg)',
                      borderColor: 'var(--chat-student-border)',
                    }
                  : {
                      backgroundColor: 'var(--chat-admin-bg)',
                      color: 'var(--chat-admin-fg)',
                      borderColor: 'var(--chat-admin-border)',
                    }
              "
            >
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="text-[10px] font-extrabold opacity-80">
                  {{ msg.senderRole === 'STUDENT' ? 'شما' : 'مدیر سیستم' }}
                </span>
                <span class="text-[9px] opacity-60">
                  {{ formatJalaliDateTime(msg.createdAt).split('ساعت')[1] || '' }}
                </span>
              </div>
              <p>{{ msg.message }}</p>
            </div>
          </template>

          <div v-else class="py-6 text-center text-fg-subtle text-xs">
            هنوز پیامی در این گفتگو رد و بدل نشده است.
          </div>
        </div>

        <!-- Lifecycle Gating Footer -->
        <!-- Active states: Sticky message input -->
        <div v-if="isChatActive" class="pt-2 border-t border-line-subtle space-y-2">
          <div class="flex items-center gap-2">
            <input
              v-model="newMessageText"
              type="text"
              placeholder="پیام خود را بنویسید..."
              class="flex-1 bg-surface-well border border-line-control rounded-xl px-3 py-2 text-xs text-fg-primary placeholder:text-fg-subtle focus:outline-none focus:border-accent-cyan"
              @keyup.enter="sendMessage"
            />
            <button
              :disabled="sendingMessage || !newMessageText.trim()"
              class="p-2.5 rounded-xl bg-accent-cyan text-accent-cyan-on hover:bg-neon-cyan-light shadow-btn-cyan disabled:opacity-50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-focus"
              @click="sendMessage"
            >
              <Send class="w-4 h-4" />
            </button>
          </div>
          <p v-if="messageError" class="text-[10px]" style="color: var(--status-danger-fg)">
            {{ messageError }}
          </p>
        </div>

        <!-- Terminal states: Thread Closed Notice -->
        <div
          v-else
          class="p-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-bold"
          style="background-color: var(--status-neutral-bg); border-color: var(--status-neutral-border); color: var(--status-neutral-fg)"
        >
          <Lock class="w-4 h-4" />
          <span>گفتگو برای این درخواست بسته شده است 🔒</span>
        </div>
      </div>
    </BottomSheet>
  </div>
</template>
