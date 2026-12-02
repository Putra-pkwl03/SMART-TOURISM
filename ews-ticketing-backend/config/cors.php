<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [
        'https://smartmdl.com',
        'https://www.smartmdl.com',
        'https://smartmandala.com',
        'https://www.smartmandala.com',
        'http://localhost:3000',
        'http://127.0.0.1:8000',
    ], 

    'allowed_origins_patterns' => [
        '#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true, // WAJIB bernilai true jika menggunakan Cookie, Session, atau Sanctum Auth
];