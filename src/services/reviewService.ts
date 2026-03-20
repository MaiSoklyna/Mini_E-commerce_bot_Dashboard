import { supabase } from '../lib/supabase'

/** List all reviews with product and user info */
export async function listReviews(params: { product_id?: number; is_visible?: boolean } = {}) {
  let query = supabase.from('reviews').select('*').order('created_at', { ascending: false })

  if (params.product_id) query = query.eq('product_id', params.product_id)
  if (params.is_visible !== undefined) query = query.eq('is_visible', params.is_visible)

  const { data: reviews, error } = await query
  if (error) throw error

  if (reviews && reviews.length > 0) {
    const productIds = Array.from(new Set(reviews.map(r => r.product_id).filter(Boolean)))
    const userIds = Array.from(new Set(reviews.map(r => r.user_id).filter(Boolean)))

    const [productsRes, usersRes] = await Promise.all([
      productIds.length > 0
        ? supabase.from('products').select('id, name').in('id', productIds)
        : { data: [] },
      userIds.length > 0
        ? supabase.from('users').select('id, first_name, last_name, username').in('id', userIds)
        : { data: [] },
    ])

    const productMap: Record<number, string> = {}
    ;(productsRes.data || []).forEach((p: any) => { productMap[p.id] = p.name })

    const userMap: Record<number, string> = {}
    ;(usersRes.data || []).forEach((u: any) => {
      userMap[u.id] = u.first_name ? `${u.first_name}${u.last_name ? ' ' + u.last_name : ''}` : u.username || `User #${u.id}`
    })

    reviews.forEach((r: any) => {
      r.product_name = productMap[r.product_id] || '—'
      r.customer_name = userMap[r.user_id] || '—'
    })
  }

  return reviews || []
}

/** Toggle review visibility */
export async function toggleVisibility(id: number, is_visible: boolean) {
  const { error } = await supabase
    .from('reviews')
    .update({ is_visible })
    .eq('id', id)

  if (error) throw error
}

/** Delete review */
export async function deleteReview(id: number) {
  const { error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', id)

  if (error) throw error
}
