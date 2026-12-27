export const conversationKinds=["comment","discussion","request","feedback"] as const;
export type ConversationKind=(typeof conversationKinds)[number];
export const COMMENT_IMAGE_LIMIT=1_500_000;
export const COMMENT_IMAGE_TYPES=["image/jpeg","image/png","image/webp"] as const;
