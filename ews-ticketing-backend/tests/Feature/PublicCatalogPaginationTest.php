<?php

namespace Tests\Feature;

use App\Models\Destination;
use App\Models\UmkmProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogPaginationTest extends TestCase
{
    use RefreshDatabase;

    public function test_destinations_support_optional_search_and_pagination_without_changing_default_response(): void
    {
        $this->createDestination('Jurug Utara');
        $this->createDestination('Jurug Tengah');
        $this->createDestination('Jurug Selatan');

        $legacyResponse = $this->getJson('/api/destinations')->assertOk();
        $this->assertCount(3, $legacyResponse->json());

        $this->getJson('/api/destinations?per_page=2&page=2&search=Jurug')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 2)
            ->assertJsonPath('pagination.per_page', 2)
            ->assertJsonPath('pagination.total', 3);
    }

    public function test_umkm_products_support_optional_search_and_pagination_without_changing_default_response(): void
    {
        $this->createProduct('Oleh Kacang A');
        $this->createProduct('Oleh Kacang B');
        $this->createProduct('Kopi Lokal');

        $this->getJson('/api/umkm/products')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/umkm/products?per_page=1&page=2&search=Oleh')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 2)
            ->assertJsonPath('pagination.per_page', 1)
            ->assertJsonPath('pagination.total', 2);
    }

    private function createDestination(string $name): Destination
    {
        return Destination::create([
            'name' => $name,
            'type' => 'destination',
            'location' => 'Ngoro-Oro',
            'ticket_price' => 10000,
            'is_active' => true,
        ]);
    }

    private function createProduct(string $name): UmkmProduct
    {
        return UmkmProduct::create([
            'name' => $name,
            'slug' => str($name)->slug(),
            'price' => 15000,
            'initial_stock' => 10,
            'stock' => 10,
            'umkm_share_amount' => 10000,
            'is_active' => true,
        ]);
    }
}