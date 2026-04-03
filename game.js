const gameConfig = {
    type: Phaser.AUTO,
    width: 1600,
    height: 900,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [Level1, Level2, Level3],
    render: {
        pixelArt: true,
        antialias: false
    }
};

const game = new Phaser.Game(gameConfig);

// Player class
class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, cyberSuit = false, blasterUpgrade = false) {
        super(scene, x, y);
        this.scene = scene;
        this.cyberSuit = cyberSuit;
        this.blasterUpgrade = blasterUpgrade;
        this.direction = 1;
        this.laserCooldown = 0;
        this.createGraphics();
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.setBounce(0);
        this.setCollideWorldBounds(true);
    }

    createGraphics() {
        const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0xffffff, 1);
        graphics.clear();
        
        if (this.cyberSuit) {
            // Cyber suit (blue/gray, glowing)
            graphics.fillStyle(0x3cb4ff, 1); // Bright blue
            graphics.fillRect(15, 20, 10, 30); // torso
            graphics.fillRect(10, 50, 8, 18); // left leg
            graphics.fillRect(22, 50, 8, 18); // right leg
            graphics.fillRect(7, 25, 8, 18); // left arm
            graphics.fillRect(25, 25, 8, 18); // right arm
            graphics.fillCircle(20, 10, 10); // helmet
            graphics.fillStyle(0x00ffff, 1); // Cyan visor
            graphics.fillRect(15, 8, 10, 6);
        } else {
            // Human-like body
            graphics.fillStyle(0xdcb478, 1); // Skin tone
            graphics.fillRect(15, 20, 10, 30); // torso
            graphics.fillRect(10, 50, 8, 18); // left leg
            graphics.fillRect(22, 50, 8, 18); // right leg
            graphics.fillRect(7, 25, 8, 18); // left arm
            graphics.fillRect(25, 25, 8, 18); // right arm
            graphics.fillCircle(20, 10, 10); // head
            graphics.fillStyle(0x000000, 1); // Eyes
            graphics.fillCircle(16, 8, 1.5);
            graphics.fillCircle(21, 8, 1.5);
        }
        
        // Gun
        this.updateGunGraphics(graphics);
        
        const texture = graphics.generateTexture('player', 40, 60);
        graphics.destroy();
        
        this.setTexture('player');
        this.setDisplaySize(40, 60);
    }

    updateGunGraphics(graphics) {
        const gunColor = this.blasterUpgrade ? 0x00ffff : 0xff0000;
        const tipColor = this.blasterUpgrade ? 0xffff00 : 0xc8c8c8;
        const gunLen = this.blasterUpgrade ? 20 : 12;
        
        if (this.direction === 1) {
            graphics.fillStyle(gunColor, 1);
            graphics.fillRect(28, 32, gunLen, 6);
            graphics.fillStyle(tipColor, 1);
            graphics.fillRect(28 + gunLen - 4, 33, 4, 4);
        } else {
            graphics.fillStyle(gunColor, 1);
            graphics.fillRect(0, 32, gunLen, 6);
            graphics.fillStyle(tipColor, 1);
            graphics.fillRect(0, 33, 4, 4);
        }
    }

    updateGun() {
        // Recreate graphics with updated gun orientation
        const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0xffffff, 1);
        graphics.clear();
        
        if (this.cyberSuit) {
            graphics.fillStyle(0x3cb4ff, 1);
            graphics.fillRect(15, 20, 10, 30);
            graphics.fillRect(10, 50, 8, 18);
            graphics.fillRect(22, 50, 8, 18);
            graphics.fillRect(7, 25, 8, 18);
            graphics.fillRect(25, 25, 8, 18);
            graphics.fillCircle(20, 10, 10);
            graphics.fillStyle(0x00ffff, 1);
            graphics.fillRect(15, 8, 10, 6);
        } else {
            graphics.fillStyle(0xdcb478, 1);
            graphics.fillRect(15, 20, 10, 30);
            graphics.fillRect(10, 50, 8, 18);
            graphics.fillRect(22, 50, 8, 18);
            graphics.fillRect(7, 25, 8, 18);
            graphics.fillRect(25, 25, 8, 18);
            graphics.fillCircle(20, 10, 10);
            graphics.fillStyle(0x000000, 1);
            graphics.fillCircle(16, 8, 1.5);
            graphics.fillCircle(21, 8, 1.5);
        }
        
        this.updateGunGraphics(graphics);
        graphics.generateTexture('player', 40, 60);
        graphics.destroy();
    }

    update(input, ammoCount) {
        const speed = 5;
        let dx = 0;

        if (input.left || input.a) {
            dx = -speed;
            if (this.direction !== -1) {
                this.direction = -1;
                this.updateGun();
            }
        }
        if (input.right || input.d) {
            dx = speed;
            if (this.direction !== 1) {
                this.direction = 1;
                this.updateGun();
            }
        }

        this.x += dx;

        if (this.cyberSuit) {
            const flySpeed = 7;
            if (input.up || input.w) {
                this.setVelocityY(-flySpeed);
            } else if (input.down || input.s) {
                this.setVelocityY(flySpeed);
            } else {
                this.setVelocityY(0);
            }
        } else {
            if ((input.up || input.w) && this.body.touching.down) {
                this.setVelocityY(-15);
            }
        }

        // Laser gun
        if (input.space && this.laserCooldown === 0 && ammoCount > 0) {
            const laserX = this.x + this.direction * 20;
            const laserY = this.y;
            new Laser(this.scene, laserX, laserY, this.direction, this.blasterUpgrade);
            this.laserCooldown = this.blasterUpgrade ? 7 : 15;
        }

        if (this.laserCooldown > 0) {
            this.laserCooldown -= 1;
        }
    }
}

// Laser class
class Laser extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, direction, upgraded = false) {
        super(scene, x, y);
        this.direction = direction;
        this.upgraded = upgraded;
        
        const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
        
        if (upgraded) {
            graphics.fillStyle(0x00ffff, 1);
            graphics.fillRect(0, 0, 36, 8);
            graphics.fillStyle(0xffff00, 1);
            graphics.fillRect(32, 2, 4, 4);
            graphics.generateTexture('laserUpgraded', 36, 8);
            this.setTexture('laserUpgraded');
            this.speed = 20;
        } else {
            graphics.fillStyle(0xff0000, 1);
            graphics.fillRect(0, 0, 20, 4);
            graphics.generateTexture('laser', 20, 4);
            this.setTexture('laser');
            this.speed = 12;
        }
        
        graphics.destroy();
        scene.add.existing(this);
        scene.physics.add.existing(this);
        scene.lasers.add(this);
        
        this.setVelocityX(this.speed * direction);
    }

    update() {
        if (this.x < -50 || this.x > 1650) {
            this.destroy();
        }
    }
}

// Platform class
class Platform extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, w, h) {
        super(scene, x, y);
        
        const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0x3c3cb4, 1); // Blue
        graphics.fillRect(0, 0, w, h);
        
        // Sci-fi stripes
        graphics.fillStyle(0x00ffff, 0.47); // Cyan with transparency
        for (let i = 0; i < w; i += 20) {
            graphics.fillRect(i, 0, 10, h / 3);
        }
        
        // Platform glow
        graphics.fillStyle(0x00ffff, 0.24);
        graphics.fillRect(0, h - 6, w, 6);
        
        graphics.generateTexture(`platform_${x}_${y}`, w, h);
        graphics.destroy();
        
        this.setTexture(`platform_${x}_${y}`);
        this.setPosition(x + w / 2, y + h / 2);
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        this.body.setImmovable(true);
    }
}

// Enemy class
class Enemy extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y);
        
        const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
        
        // Monster body
        graphics.fillStyle(0x50ff50, 1); // Green
        graphics.fillEllipse(24, 24, 48, 32);
        graphics.fillStyle(0x00b400, 1); // Dark green
        graphics.fillEllipse(24, 16, 32, 32);
        
        // Eyes
        graphics.fillStyle(0xff0000, 1); // Red
        graphics.fillCircle(16, 16, 4);
        graphics.fillCircle(32, 16, 4);
        
        // Teeth
        graphics.fillStyle(0xffffff, 1); // White
        for (let i = 12; i < 36; i += 6) {
            graphics.fillRect(i, 36, 4, 8);
        }
        
        graphics.generateTexture(`enemy_${x}_${y}`, 48, 48);
        graphics.destroy();
        
        this.setTexture(`enemy_${x}_${y}`);
        this.setPosition(x, y);
        
        scene.add.existing(this);
        scene.physics.add.existing(this);
        
        this.direction = Math.random() < 0.5 ? -1 : 1;
        this.speed = 2 + Math.random() * 1;
        this.setVelocityX(this.direction * this.speed);
        
        scene.enemies.add(this);
    }

    update(platforms) {
        // Apply gravity
        if (!this.body.touching.down) {
            // Let physics handle it
        }

        // Boundary and collision
        if (this.x < 0 || this.x > 1600) {
            this.direction *= -1;
            this.setVelocityX(this.direction * this.speed);
        }
    }
}

// Level 1
class Level1 extends Phaser.Scene {
    constructor() {
        super('Level1');
    }

    create() {
        this.cameras.main.setBounds(0, 0, 1600, 900);
        this.physics.world.setBounds(0, 0, 1600, 900);
        
        // Background
        this.add.rectangle(800, 450, 1600, 900, 0x0a0a1e);
        
        // Initialize groups
        this.platforms = this.physics.add.staticGroup();
        this.lasers = this.physics.add.group();
        this.enemies = this.physics.add.group();
        this.hearts = [];
        this.ammo = [];
        this.coins = [];
        
        // Create platforms
        new Platform(this, 0, 880, 1600, 20);      // Ground
        new Platform(this, 200, 780, 200, 20);    // Step 1
        new Platform(this, 400, 680, 200, 20);    // Step 2
        new Platform(this, 600, 580, 200, 20);    // Step 3
        new Platform(this, 800, 480, 200, 20);    // Step 4
        new Platform(this, 1000, 380, 200, 20);   // Step 5
        new Platform(this, 1200, 280, 200, 20);   // Step 6
        new Platform(this, 1400, 180, 150, 20);   // Top
        
        // Create player
        this.player = new Player(this, 100, 800);
        
        // Collectibles
        this.createHeart(350, 650);
        this.createAmmo(750, 620);
        this.createCoin(950, 470);
        this.createCoin(1450, 150);
        
        // Door
        this.door = new Phaser.Geom.Rectangle(1520, 140, 40, 60);
        
        // Enemies
        new Enemy(this, 500, 850);
        new Enemy(this, 900, 550);
        new Enemy(this, 1300, 180);
        
        // Input
        this.input = {
            left: false,
            right: false,
            up: false,
            down: false,
            a: false,
            d: false,
            w: false,
            s: false,
            space: false
        };
        
        this.keys = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.LEFT,
            right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            up: Phaser.Input.Keyboard.KeyCodes.UP,
            down: Phaser.Input.Keyboard.KeyCodes.DOWN,
            a: Phaser.Input.Keyboard.KeyCodes.A,
            d: Phaser.Input.Keyboard.KeyCodes.D,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            s: Phaser.Input.Keyboard.KeyCodes.S,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE,
            r: Phaser.Input.Keyboard.KeyCodes.R
        });
        
        // Game state
        this.heartCount = 5;
        this.ammoCount = 20;
        this.coinCount = 0;
        this.dead = false;
        this.immunityTimer = 0;
        this.levelNumber = 1;
        this.completed = false;
        
        // Physics
        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.enemies, this.platforms);
        
        // UI text
        this.uiText = this.add.text(20, 20, '', { fontSize: '24px', fill: '#00ff00' }).setScrollFactor(0);
    }

    createHeart(x, y) {
        const heart = this.add.rectangle(x, y, 24, 24, 0xff0064);
        this.hearts.push(heart);
    }

    createAmmo(x, y) {
        const ammo = this.add.rectangle(x, y, 24, 24, 0xc8c800);
        this.ammo.push(ammo);
    }

    createCoin(x, y) {
        const coin = this.add.circle(x, y, 10, 0xffd700);
        this.coins.push(coin);
    }

    update() {
        // Update input
        this.input.left = this.keys.left.isDown;
        this.input.right = this.keys.right.isDown;
        this.input.up = this.keys.up.isDown;
        this.input.down = this.keys.down.isDown;
        this.input.a = this.keys.a.isDown;
        this.input.d = this.keys.d.isDown;
        this.input.w = this.keys.w.isDown;
        this.input.s = this.keys.s.isDown;
        this.input.space = this.keys.space.isDown;
        
        if (this.dead) {
            this.uiText.setText(`LEVEL ${this.levelNumber}\nHearts: ${this.heartCount}\nAmmo: ${this.ammoCount}\nCoins: ${this.coinCount}\n\nYOU DIED!\nPress R to Respawn`);
            if (this.keys.r.isDown) {
                this.heartCount = 5;
                this.player.x = 100;
                this.player.y = 800;
                this.dead = false;
                this.immunityTimer = 300;
            }
            return;
        }

        // Update immunity timer
        if (this.immunityTimer > 0) {
            this.immunityTimer -= 1;
        }

        // Check enemy collision
        if (this.immunityTimer === 0) {
            this.enemies.children.entries.forEach(enemy => {
                if (this.physics.overlap(this.player, enemy)) {
                    this.heartCount -= 1;
                    this.player.x = 100;
                    this.player.y = 800;
                    this.immunityTimer = 300;
                }
            });
        }

        // Game over
        if (this.heartCount <= 0) {
            this.dead = true;
            return;
        }

        // Update player
        const prevLaserCount = this.lasers.children.entries.length;
        this.player.update(this.input, this.ammoCount);

        if (this.lasers.children.entries.length > prevLaserCount) {
            this.ammoCount -= 1;
        }

        // Update lasers
        this.lasers.children.entries.forEach(laser => {
            laser.update();
        });

        // Update enemies
        this.enemies.children.entries.forEach(enemy => {
            enemy.update(this.platforms);
        });

        // Laser-enemy collision
        this.physics.overlap(this.lasers, this.enemies, (laser, enemy) => {
            laser.destroy();
            enemy.destroy();
        });

        // Collectibles
        this.hearts = this.hearts.filter(heart => {
            if (this.physics.overlap(this.player, heart)) {
                heart.destroy();
                this.heartCount += 1;
                return false;
            }
            return true;
        });

        this.ammo = this.ammo.filter(ammo => {
            if (this.physics.overlap(this.player, ammo)) {
                ammo.destroy();
                this.ammoCount += 3;
                return false;
            }
            return true;
        });

        this.coins = this.coins.filter(coin => {
            if (this.physics.overlap(this.player, coin)) {
                coin.destroy();
                this.coinCount += 1;
                return false;
            }
            return true;
        });

        // Door collision
        if (Phaser.Geom.Rectangle.Overlaps(this.door, this.player.getBounds())) {
            this.completed = true;
            this.scene.start('Level2');
        }

        // Draw door
        // Update UI
        this.uiText.setText(`LEVEL ${this.levelNumber}\nHearts: ${this.heartCount} | Ammo: ${this.ammoCount} | Coins: ${this.coinCount}${this.immunityTimer > 0 ? '\n◆ IMMUNE ◆' : ''}`);
    }

    render() {
        // Draw door
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0x1ec8ff, 1);
        graphics.fillRect(this.door.x, this.door.y, this.door.width, this.door.height);
        graphics.lineStyle(4, 0xffffff);
        graphics.strokeRect(this.door.x, this.door.y, this.door.width, this.door.height);
        graphics.generateTexture('door', this.door.width, this.door.height);
        graphics.destroy();
    }
}

// Level 2
class Level2 extends Phaser.Scene {
    constructor() {
        super('Level2');
    }

    create() {
        this.add.text(800, 450, 'LEVEL 2 - Coming Soon!', {
            fontSize: '48px',
            fill: '#00ff00',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(800, 550, 'Press SPACE to return to Level 1', {
            fontSize: '24px',
            fill: '#00ffff',
            align: 'center'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () => {
            this.scene.start('Level1');
        });
    }
}

// Level 3
class Level3 extends Phaser.Scene {
    constructor() {
        super('Level3');
    }

    create() {
        this.add.text(800, 450, 'LEVEL 3 - Coming Soon!', {
            fontSize: '48px',
            fill: '#00ff00',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(800, 550, 'Press SPACE to return to Level 1', {
            fontSize: '24px',
            fill: '#00ffff',
            align: 'center'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () => {
            this.scene.start('Level1');
        });
    }
}