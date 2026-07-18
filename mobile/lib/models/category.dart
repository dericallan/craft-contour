class Category {
  final String id;
  final String? parentId;
  final String name;
  final String slug;
  final List<Category> children;

  Category({
    required this.id,
    required this.parentId,
    required this.name,
    required this.slug,
    required this.children,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'] as String,
      parentId: json['parent_id'] as String?,
      name: json['name'] as String,
      slug: json['slug'] as String,
      children: (json['children'] as List<dynamic>? ?? [])
          .map((c) => Category.fromJson(c as Map<String, dynamic>))
          .toList(),
    );
  }
}
