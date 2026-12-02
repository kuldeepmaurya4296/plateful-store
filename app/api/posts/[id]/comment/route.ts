import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/connection';
import { Post } from '@/lib/db/models/Post';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Please sign in to comment.' }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { text, userAvatar } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Comment text is required.' }, { status: 400 });
    }

    const newComment = {
      id: `c_${Date.now()}`,
      userName: user.name || user.username || 'Guest',
      userAvatar: userAvatar || (user.name ? user.name[0].toUpperCase() : 'U'),
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    const post = await Post.findOneAndUpdate(
      { id },
      { 
        $inc: { commentsCount: 1 },
        $push: { commentsList: newComment }
      },
      { new: true }
    ).lean();

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    return NextResponse.json(post);
  } catch (error: unknown) {
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') }, { status: 500 });
  }
}
