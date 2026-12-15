import { mockReplies } from '../data/mock';
import type { Message } from '../domain/types';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { getCurrentUserId } from './auth';
import { assertNoError, requireData, ServiceError } from './errors';
import { mockState } from './mockState';

function mapMessage(row: {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}, currentUserId: string): Message {
  return {
    id: row.id,
    matchId: row.match_id,
    sender: row.sender_id === currentUserId ? 'me' : 'them',
    text: row.body,
    createdAt: row.created_at,
  };
}

export async function listMessages(matchId: string): Promise<Message[]> {
  if (!isSupabaseConfigured) {
    return mockState.messages.filter((message) => message.matchId === matchId);
  }

  const currentUserId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('messages')
    .select('*')
    .eq('match_id', matchId)
    .order('created_at', { ascending: true });
  assertNoError(error, 'Não foi possível carregar a conversa.');
  return (data ?? []).map((row) => mapMessage(row, currentUserId));
}

export async function sendMessage(matchId: string, text: string): Promise<Message> {
  const body = text.trim();
  if (!body) throw new ServiceError('Escreva uma mensagem antes de enviar.', 'empty_message');
  if (body.length > 2000) throw new ServiceError('Mensagem muito longa.', 'message_too_long');

  if (!isSupabaseConfigured) {
    const message: Message = {
      id: `${Date.now()}-me`,
      matchId,
      sender: 'me',
      text: body,
      createdAt: new Date().toISOString(),
    };
    mockState.messages = [...mockState.messages, message];

    // Resposta fictícia apenas para demonstrar o fluxo sem backend.
    setTimeout(() => {
      mockState.messages = [
        ...mockState.messages,
        {
          id: `${Date.now()}-them`,
          matchId,
          sender: 'them',
          text: mockReplies[Math.floor(Math.random() * mockReplies.length)],
          createdAt: new Date().toISOString(),
        },
      ];
    }, 900);

    return message;
  }

  const currentUserId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('messages')
    .insert({ match_id: matchId, sender_id: currentUserId, body })
    .select('*')
    .single();
  return mapMessage(requireData(data, error, 'Não foi possível enviar a mensagem.'), currentUserId);
}

export async function markMessagesRead(matchId: string): Promise<number> {
  if (!isSupabaseConfigured) {
    mockState.matches = mockState.matches.map((match) =>
      match.id === matchId ? { ...match, unread: 0 } : match,
    );
    return 0;
  }

  const { data, error } = await requireSupabase().rpc('mark_messages_read', {
    p_match_id: matchId,
  });
  assertNoError(error, 'Não foi possível marcar mensagens como lidas.');
  return data ?? 0;
}

export function subscribeToMessages(
  matchId: string,
  onMessage: (message: Message) => void,
): () => void {
  if (!isSupabaseConfigured) return () => undefined;

  const supabase = requireSupabase();
  let currentUserId = '';
  void getCurrentUserId().then((id) => {
    currentUserId = id;
  });

  const channel = supabase
    .channel(`messages:${matchId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${matchId}`,
      },
      (payload) => {
        const row = payload.new as {
          id: string;
          match_id: string;
          sender_id: string;
          body: string;
          created_at: string;
        };
        onMessage(mapMessage(row, currentUserId));
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
