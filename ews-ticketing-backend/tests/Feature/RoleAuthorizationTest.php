<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Destination;
use App\Models\Ticket;
use App\Models\TicketItem;
use App\Models\UmkmProduct;
use App\Models\ConsignmentSettlement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_always_assigns_the_visitor_role(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'New User',
            'email' => 'new-user@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])
            ->assertCreated()
            ->assertJsonPath('user.role', 'visitor')
            ->assertJsonPath('expires_in', config('sanctum.expiration') * 60);

        $this->assertDatabaseHas('users', [
            'email' => 'new-user@example.com',
            'role' => 'visitor',
        ]);
    }

    public function test_protected_api_routes_require_authentication(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    public function test_role_specific_routes_reject_other_authenticated_roles(): void
    {
        $visitor = User::factory()->create(['role' => 'visitor']);
        $officer = User::factory()->create(['role' => 'ticketing_officer']);
        $umkm = User::factory()->create(['role' => 'umkm_mitra']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($visitor, 'sanctum')
            ->getJson('/api/tickets')
            ->assertForbidden();

        $this->actingAs($visitor, 'sanctum')
            ->postJson('/api/destinations')
            ->assertForbidden();

        $this->actingAs($visitor, 'sanctum')
            ->postJson('/api/tickets/verify')
            ->assertForbidden();

        $this->actingAs($officer, 'sanctum')
            ->getJson('/api/admin/consignments')
            ->assertForbidden();

        $this->actingAs($officer, 'sanctum')
            ->postJson('/api/umkm/cashier/sales')
            ->assertForbidden();

        $this->actingAs($umkm, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();

        $this->actingAs($umkm, 'sanctum')
            ->postJson('/api/tickets')
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/umkm/cashier/products')
            ->assertForbidden();
    }

    public function test_each_role_can_access_its_own_dashboard_or_ticket_data(): void
    {
        $visitor = User::factory()->create(['role' => 'visitor']);
        $officer = User::factory()->create(['role' => 'ticketing_officer']);
        $umkm = User::factory()->create(['role' => 'umkm_mitra']);

        $this->actingAs($visitor, 'sanctum')
            ->getJson('/api/user/tickets')
            ->assertOk();

        $this->actingAs($officer, 'sanctum')
            ->getJson('/api/tickets/scanned-logs')
            ->assertOk();

        $this->actingAs($umkm, 'sanctum')
            ->getJson('/api/umkm/cashier/products')
            ->assertOk()
            ->assertJsonPath('status', 'success');
    }

    public function test_admin_consignment_list_supports_server_pagination(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $visitor = User::factory()->create(['role' => 'visitor']);
        $destination = $this->createDestination();
        $product = $this->createProduct('Kopi Konsinyasi', 10);

        foreach (range(1, 3) as $index) {
            $ticket = Ticket::create([
                'ticket_code' => "JT-CONSIGN-{$index}",
                'destination_id' => $destination->id,
                'user_id' => $visitor->id,
                'visitor_count' => 1,
                'visit_date' => today(),
                'total_price' => 50000,
                'payment_status' => 'paid',
                'ticket_status' => 'valid',
            ]);

            ConsignmentSettlement::create([
                'ticket_id' => $ticket->id,
                'umkm_product_id' => $product->id,
                'qty' => 1,
                'total_umkm_income' => 10000,
                'total_pokdarwis_income' => 40000,
                'status' => 'pending',
            ]);
        }

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/consignments?per_page=2&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 2)
            ->assertJsonPath('pagination.per_page', 2)
            ->assertJsonPath('pagination.total', 3)
            ->assertJsonPath('summary.overall_umkm_income', 30000)
            ->assertJsonPath('summary.overall_pokdarwis_income', 120000);
    }

    public function test_admin_ticket_list_supports_server_pagination_and_search(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $visitor = User::factory()->create(['role' => 'visitor']);
        $destination = $this->createDestination();

        foreach (range(1, 3) as $index) {
            Ticket::create([
                'ticket_code' => "JT-PAGE-{$index}",
                'destination_id' => $destination->id,
                'user_id' => $visitor->id,
                'visitor_count' => 1,
                'visit_date' => today(),
                'total_price' => 50000,
                'payment_status' => 'paid',
                'ticket_status' => 'valid',
                'payment_method' => 'qris',
            ]);
        }

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/tickets?per_page=2&page=2&search=JT-PAGE&status=paid&payment_method=qris')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('pagination.current_page', 2)
            ->assertJsonPath('pagination.last_page', 2)
            ->assertJsonPath('pagination.per_page', 2)
            ->assertJsonPath('pagination.total', 3);
    }

    public function test_ticketing_officer_cannot_verify_an_unpaid_ticket(): void
    {
        $officer = User::factory()->create(['role' => 'ticketing_officer']);
        $visitor = User::factory()->create(['role' => 'visitor']);
        $destination = Destination::create([
            'name' => 'Jurug Gedhe',
            'type' => 'destination',
            'location' => 'Ngoro-Oro',
            'ticket_price' => 10000,
            'is_active' => true,
        ]);
        $ticket = Ticket::create([
            'ticket_code' => 'JT-UNPAID-001',
            'destination_id' => $destination->id,
            'user_id' => $visitor->id,
            'visitor_count' => 1,
            'total_price' => 10000,
            'visit_date' => today(),
            'payment_status' => 'pending',
            'ticket_status' => 'valid',
        ]);

        $this->actingAs($officer, 'sanctum')
            ->postJson('/api/tickets/verify', ['ticket_code' => $ticket->ticket_code])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Tiket belum diverifikasi pembayarannya oleh Admin.');

        $this->assertDatabaseHas('tickets', [
            'id' => $ticket->id,
            'ticket_status' => 'valid',
        ]);
    }

    public function test_ticket_verification_records_missing_commission_for_a_past_visit_date(): void
    {
        $officer = User::factory()->create(['role' => 'ticketing_officer']);
        $visitor = User::factory()->create(['role' => 'visitor']);
        $destination = $this->createDestination();
        $product = $this->createProduct('Kopi Konsinyasi', 5);
        $ticket = $this->createBundledTicket($visitor, $destination, $product, today()->subDay(), 2);
        TicketItem::create([
            'ticket_id' => $ticket->id,
            'umkm_product_id' => $product->id,
            'quantity' => 1,
            'subtotal_price' => 0,
        ]);

        $this->actingAs($officer, 'sanctum')
            ->postJson('/api/tickets/verify', ['ticket_code' => $ticket->ticket_code])
            ->assertOk()
            ->assertJsonPath('data.ticket_status', 'used');

        $this->assertDatabaseHas('consignment_settlements', [
            'ticket_id' => $ticket->id,
            'umkm_product_id' => $product->id,
            'qty' => 3,
            'total_umkm_income' => 30000,
            'total_pokdarwis_income' => 20000,
        ]);
        $this->assertDatabaseHas('umkm_products', ['id' => $product->id, 'stock' => 5]);

        $this->actingAs($officer, 'sanctum')
            ->postJson('/api/tickets/verify', ['ticket_code' => $ticket->ticket_code])
            ->assertUnprocessable();

        $this->assertDatabaseCount('consignment_settlements', 1);
    }

    public function test_payment_approval_reports_insufficient_product_stock_and_rolls_back(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $visitor = User::factory()->create(['role' => 'visitor']);
        $destination = $this->createDestination();
        $availableProduct = $this->createProduct('Produk Tersedia', 3);
        $emptyProduct = $this->createProduct('Produk Habis', 0);
        $ticket = Ticket::create([
            'ticket_code' => 'JT-STOCK-001',
            'destination_id' => $destination->id,
            'user_id' => $visitor->id,
            'visitor_count' => 1,
            'visit_date' => today(),
            'total_price' => 50000,
            'payment_status' => 'pending',
            'ticket_status' => 'valid',
        ]);
        TicketItem::create([
            'ticket_id' => $ticket->id,
            'umkm_product_id' => $availableProduct->id,
            'quantity' => 1,
            'subtotal_price' => 0,
        ]);
        TicketItem::create([
            'ticket_id' => $ticket->id,
            'umkm_product_id' => $emptyProduct->id,
            'quantity' => 1,
            'subtotal_price' => 0,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/tickets/{$ticket->id}/approve")
            ->assertUnprocessable()
            ->assertJsonPath('message', "Verifikasi gagal: stok produk 'Produk Habis' tidak mencukupi. Sisa stok: 0, jumlah pesanan: 1.");

        $this->assertDatabaseHas('tickets', [
            'id' => $ticket->id,
            'payment_status' => 'pending',
            'ticket_status' => 'valid',
        ]);
        $this->assertDatabaseHas('umkm_products', ['id' => $availableProduct->id, 'stock' => 3]);
        $this->assertDatabaseCount('consignment_settlements', 0);
    }

    private function createDestination(): Destination
    {
        return Destination::create([
            'name' => 'Jurug Gedhe',
            'type' => 'destination',
            'location' => 'Ngoro-Oro',
            'ticket_price' => 50000,
            'is_active' => true,
        ]);
    }

    private function createProduct(string $name, int $stock): UmkmProduct
    {
        return UmkmProduct::create([
            'name' => $name,
            'slug' => str($name)->slug(),
            'price' => 15000,
            'initial_stock' => $stock,
            'stock' => $stock,
            'umkm_share_amount' => 10000,
            'is_active' => true,
        ]);
    }

    private function createBundledTicket(
        User $visitor,
        Destination $destination,
        UmkmProduct $product,
        \Illuminate\Support\Carbon $visitDate,
        int $quantity
    ): Ticket {
        $ticket = Ticket::create([
            'ticket_code' => 'JT-PAST-001',
            'destination_id' => $destination->id,
            'user_id' => $visitor->id,
            'visitor_count' => 1,
            'visit_date' => $visitDate,
            'total_price' => 50000,
            'payment_status' => 'paid',
            'ticket_status' => 'valid',
        ]);
        TicketItem::create([
            'ticket_id' => $ticket->id,
            'umkm_product_id' => $product->id,
            'quantity' => $quantity,
            'subtotal_price' => 0,
        ]);

        return $ticket;
    }
}
