import '../models/category.dart';
import '../models/product.dart';
import 'api_client.dart';

class ProductService {
  static Future<PaginatedProducts> listProducts({
    String? categoryId,
    String? query,
    int page = 1,
    int pageSize = 20,
  }) async {
    final params = <String, String>{
      'page': page.toString(),
      'page_size': pageSize.toString(),
      if (categoryId != null) 'category': categoryId,
      if (query != null && query.isNotEmpty) 'q': query,
    };
    final json = await ApiClient.request('/products', queryParams: params);
    return PaginatedProducts.fromJson(json as Map<String, dynamic>);
  }

  static Future<Product> getProduct(String id) async {
    final json = await ApiClient.request('/products/$id');
    return Product.fromJson(json as Map<String, dynamic>);
  }

  static Future<List<Category>> listCategories() async {
    final json = await ApiClient.request('/categories');
    return (json as List<dynamic>).map((c) => Category.fromJson(c as Map<String, dynamic>)).toList();
  }
}
