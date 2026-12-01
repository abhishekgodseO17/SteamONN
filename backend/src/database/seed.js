import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const games = [
  { title:'Cyberpunk 2077', app:1091500, developer:'CD PROJEKT RED', publisher:'CD PROJEKT RED', date:'2020-12-10', price:59.99, discount:40, genres:['Action','RPG','Open World'], featured:true, description:'Night City never sleeps. Become a cyberpunk mercenary and carve out your legend in a sprawling open world.' },
  { title:'Elden Ring', app:1245620, developer:'FromSoftware, Inc.', publisher:'Bandai Namco Entertainment', date:'2022-02-25', price:59.99, discount:25, genres:['RPG','Action','Adventure'], featured:true, description:'Rise, Tarnished, and be guided by grace to brandish the power of the Elden Ring.' },
  { title:'Red Dead Redemption 2', app:1174180, developer:'Rockstar Games', publisher:'Rockstar Games', date:'2019-12-05', price:59.99, discount:35, genres:['Action','Adventure','Open World'], featured:true, description:'Arthur Morgan and the Van der Linde gang are outlaws on the run in America at the dawn of the modern age.' },
  { title:'Grand Theft Auto V', app:271590, developer:'Rockstar North', publisher:'Rockstar Games', date:'2015-04-14', price:29.99, discount:50, genres:['Action','Open World'], featured:false, description:'Explore the sun-soaked sprawl of Los Santos in a story of ambition, heists, and life on the edge.' },
  { title:"Baldur's Gate 3", app:1086940, developer:'Larian Studios', publisher:'Larian Studios', date:'2023-08-03', price:59.99, discount:15, genres:['RPG','Adventure','Strategy'], featured:true, description:'Gather your party and return to the Forgotten Realms in a story of friendship, betrayal, and the power of choice.' },
  { title:'The Witcher 3: Wild Hunt', app:292030, developer:'CD PROJEKT RED', publisher:'CD PROJEKT RED', date:'2015-05-18', price:39.99, discount:70, genres:['RPG','Adventure','Open World'], featured:false, description:'Become Geralt of Rivia, a monster slayer for hire, and track down the child of prophecy.' },
  { title:'Resident Evil 4', app:2050650, developer:'CAPCOM Co., Ltd.', publisher:'CAPCOM Co., Ltd.', date:'2023-03-24', price:39.99, discount:30, genres:['Horror','Action'], featured:false, description:'Six years after Raccoon City, Leon Kennedy is sent to rescue the president’s daughter in a remote European village.' },
  { title:'Hogwarts Legacy', app:990080, developer:'Avalanche Software', publisher:'Warner Bros. Games', date:'2023-02-10', price:59.99, discount:45, genres:['RPG','Adventure'], featured:false, description:'Embark on a journey through the wizarding world and uncover an ancient secret.' },
  { title:'Stardew Valley', app:413150, developer:'ConcernedApe', publisher:'ConcernedApe', date:'2016-02-26', price:14.99, discount:0, genres:['Indie','Simulation','Adventure'], featured:false, description:'You have inherited your grandfather’s old farm plot. Turn overgrown fields into a thriving home.' },
  { title:'Terraria', app:105600, developer:'Re-Logic', publisher:'Re-Logic', date:'2011-05-16', price:9.99, discount:0, genres:['Indie','Adventure','Action'], featured:false, description:'Dig, fight, explore, build. Nothing is impossible in this action-packed sandbox adventure.' },
  { title:'Counter-Strike 2', app:730, developer:'Valve', publisher:'Valve', date:'2023-09-27', price:0, discount:0, genres:['Action','Sports'], featured:false, description:'A free-to-play competitive shooter built on the next generation of the Counter-Strike engine.' },
  { title:'Hades', app:1145360, developer:'Supergiant Games', publisher:'Supergiant Games', date:'2020-09-17', price:24.99, discount:35, genres:['Action','Indie','RPG'], featured:false, description:'Defy the god of the dead as you hack and slash out of the Underworld in this rogue-like dungeon crawler.' },
  { title:'Hollow Knight', app:367520, developer:'Team Cherry', publisher:'Team Cherry', date:'2017-02-24', price:14.99, discount:0, genres:['Indie','Adventure','Action'], featured:false, description:'Forge your own path in a vast, ruined kingdom of insects and heroes.' },
  { title:'Sekiro: Shadows Die Twice', app:814380, developer:'FromSoftware, Inc.', publisher:'Activision', date:'2019-03-21', price:59.99, discount:50, genres:['Action','Adventure'], featured:false, description:'Carve your own clever path to vengeance in a dark and twisted world.' },
  { title:'Portal 2', app:620, developer:'Valve', publisher:'Valve', date:'2011-04-18', price:9.99, discount:0, genres:['Puzzle','Adventure','Indie'], featured:false, description:'The highly anticipated sequel to the 2007 Game of the Year features a cast of new characters and mind-bending puzzles.' },
  { title:'God of War', app:1593500, developer:'Santa Monica Studio', publisher:'PlayStation Publishing LLC', date:'2022-01-14', price:49.99, discount:40, genres:['Action','Adventure','RPG'], featured:false, description:'With his son Atreus, Kratos journeys through the Norse wilds to fulfill a deeply personal promise.' },
  { title:'Black Myth: Wukong', app:2358720, developer:'Game Science', publisher:'Game Science', date:'2024-08-20', price:59.99, discount:10, genres:['Action','RPG','Adventure'], featured:false, description:'Embark as the Destined One to venture into a world of challenges and wonders.' },
  { title:'Subnautica', app:264710, developer:'Unknown Worlds Entertainment', publisher:'Unknown Worlds Entertainment', date:'2018-01-23', price:29.99, discount:50, genres:['Adventure','Simulation','Indie'], featured:false, description:'Descend into the depths of an alien underwater world filled with wonder and peril.' },
  { title:'DOOM Eternal', app:782330, developer:'id Software', publisher:'Bethesda Softworks', date:'2020-03-20', price:39.99, discount:60, genres:['Action','Horror'], featured:false, description:'Experience the ultimate combination of speed and power as you rip and tear across dimensions.' },
  { title:'Minecraft Dungeons', app:1672970, developer:'Mojang Studios', publisher:'Xbox Game Studios', date:'2021-09-22', price:19.99, discount:0, genres:['Adventure','Action','RPG'], featured:false, description:'Fight your way through an all-new action-adventure game inspired by classic dungeon crawlers.' },
  { title:'No Man’s Sky', app:275850, developer:'Hello Games', publisher:'Hello Games', date:'2016-08-12', price:59.99, discount:60, genres:['Adventure','Simulation','Open World'], featured:false, description:'Explore an infinite universe, discover new worlds, and build a life among the stars.' },
  { title:'Hades II', app:1145350, developer:'Supergiant Games', publisher:'Supergiant Games', date:'2024-05-06', price:29.99, discount:0, genres:['Action','Indie','RPG'], featured:false, description:'Battle beyond the Underworld using dark sorcery in this next chapter of the rogue-like dungeon crawler.' },
];

export async function seedDatabase({ includeDemoAccounts = process.env.VERCEL !== '1', connection = null } = {}) {
  const client = connection || await pool.connect();
  try {
    await client.query('BEGIN');
    let playerId = null;
    if (includeDemoAccounts && process.env.DEMO_PASSWORD) {
      const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD, 10);
      const player = await client.query(`INSERT INTO users(username,email,password_hash,role,display_name,profile_bio) VALUES('gamer','gamer@gamevault.local',$1,'user','Vault Explorer','Collecting worlds, one game at a time.') ON CONFLICT(email) DO UPDATE SET username=EXCLUDED.username RETURNING user_id`, [passwordHash]);
      await client.query(`INSERT INTO users(username,email,password_hash,role,display_name) VALUES('admin','admin@gamevault.local',$1,'admin','Vault Admin') ON CONFLICT(email) DO UPDATE SET username=EXCLUDED.username,role='admin'`, [passwordHash]);
      playerId = player.rows[0].user_id;
    }
    const genreNames=['Action','Adventure','RPG','Strategy','Simulation','Sports','Horror','Indie','Puzzle','Open World'];
    for(const name of genreNames) await client.query('INSERT INTO genres(genre_name) VALUES($1) ON CONFLICT(genre_name) DO NOTHING',[name]);
    const gameIds={};
    for(const item of games){
      const dev=await client.query('INSERT INTO developers(developer_name) VALUES($1) ON CONFLICT(developer_name) DO UPDATE SET developer_name=EXCLUDED.developer_name RETURNING developer_id',[item.developer]);
      const pub=await client.query('INSERT INTO publishers(publisher_name) VALUES($1) ON CONFLICT(publisher_name) DO UPDATE SET publisher_name=EXCLUDED.publisher_name RETURNING publisher_id',[item.publisher]);
      const image=`https://cdn.akamai.steamstatic.com/steam/apps/${item.app}/header.jpg`;
      const game=await client.query(`INSERT INTO games(title,description,developer_id,publisher_id,release_date,price,discount_percentage,cover_image,banner_image,is_featured)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(title,developer_id) DO UPDATE SET description=EXCLUDED.description,price=EXCLUDED.price,discount_percentage=EXCLUDED.discount_percentage,cover_image=EXCLUDED.cover_image,banner_image=EXCLUDED.banner_image,is_featured=EXCLUDED.is_featured RETURNING game_id`,[item.title,item.description,dev.rows[0].developer_id,pub.rows[0].publisher_id,item.date,item.price,item.discount,image,image,item.featured]);
      const gameId=game.rows[0].game_id;gameIds[item.title]=gameId;
      for(const genreName of item.genres){const genre=await client.query('SELECT genre_id FROM genres WHERE genre_name=$1',[genreName]);await client.query('INSERT INTO game_genres(game_id,genre_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[gameId,genre.rows[0].genre_id]);}
      await client.query('INSERT INTO game_media(game_id,image_url,caption,sort_order) VALUES($1,$2,$3,1) ON CONFLICT DO NOTHING',[gameId,image,`${item.title} artwork`]);
    }
    if (playerId) {
      const owned=['Stardew Valley','Portal 2','Hades'];
      const order=await client.query('INSERT INTO orders(user_id,total_amount) SELECT $1,COALESCE(SUM(ROUND(g.price*(100-g.discount_percentage)/100.0,2)),0) FROM games g WHERE g.title=ANY($2::text[]) AND NOT EXISTS(SELECT 1 FROM orders WHERE user_id=$1) RETURNING order_id,total_amount',[playerId,owned]);
      if(order.rowCount){
        for(const title of owned){const id=gameIds[title];const game=await client.query('SELECT price,discount_percentage FROM games WHERE game_id=$1',[id]);const cost=(Number(game.rows[0].price)*(100-Number(game.rows[0].discount_percentage))/100).toFixed(2);const item=await client.query('INSERT INTO order_items(order_id,game_id,purchase_price) VALUES($1,$2,$3) RETURNING order_item_id',[order.rows[0].order_id,id,cost]);await client.query('INSERT INTO user_library(user_id,game_id,order_item_id) VALUES($1,$2,$3) ON CONFLICT(user_id,game_id) DO NOTHING',[playerId,id,item.rows[0].order_item_id]);}
      }
      await client.query('INSERT INTO wishlist(user_id,game_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[playerId,gameIds['Elden Ring']]);
      await client.query('INSERT INTO reviews(user_id,game_id,rating,review_text) VALUES($1,$2,5,$3) ON CONFLICT(user_id,game_id) DO NOTHING',[playerId,gameIds['Stardew Valley'],'A cozy game I keep coming back to. Great soundtrack and lots to discover.']);
    }
    await client.query('COMMIT');
    console.log(`Seeded ${games.length} games and ${genreNames.length} genres${playerId ? ', plus local demo accounts' : ''}.`);
  }catch(error){await client.query('ROLLBACK');throw error;}finally{if (!connection) client.release();}
}

if (process.argv[1]?.endsWith('seed.js')) seedDatabase().then(()=>pool.end()).catch(async error=>{console.error(error);await pool.end();process.exitCode=1;});
