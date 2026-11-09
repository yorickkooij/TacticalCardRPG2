using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Audio;
using Microsoft.Xna.Framework.Content;
using Microsoft.Xna.Framework.GamerServices;
using Microsoft.Xna.Framework.Graphics;
using Microsoft.Xna.Framework.Input;
using Microsoft.Xna.Framework.Media;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;

namespace TacticalCardRPG
{
    class SelectionTrail
    {
        List<Trailpart> parts = new List<Trailpart>();
        public AStar path;
        public SelectionTrail(AStar path)
        {
            if (path == null) return;
            AStar.Node lastpart = null;
            AStar.Node part = path.lastnode;
            this.path = path;
            while (part != null)
            {
                Trailpart x = new Trailpart(part.location);
                if (part.Parent != null)
                    x.Connect(part.Parent.location);
                if (lastpart != null)
                    x.Connect(lastpart.location);
                lastpart = part;
                part = part.Parent;
                if(lastpart!=path.lastnode&&lastpart!=path.firstnode)//drawing these parts looks ugly.
                    parts.Add(x);
            }
        }
        public void Draw(SpriteBatch s, Vector2 offset)
        {
            foreach (Trailpart t in parts)
                t.Draw(s, offset);
        }
    }
    class Trailpart
    {
        Point fieldLoc;
        Texture2D trail = GameEnvironment.ResourceManager.getResource<Texture2D>("selection_trail");
        bool north, east, south, west; // connections

        public Trailpart(Point fieldLocation)
        {
            fieldLoc = fieldLocation;
        }
        public void Connect(Point p)
        {
            if (p.X == fieldLoc.X)//possibly north or south
            {
                if (p.Y + 1 == fieldLoc.Y)
                    north = true;
                if (p.Y - 1 == fieldLoc.Y)
                    south = true;
            }
            if (p.Y == fieldLoc.Y)//possibly west or east
            {
                if (p.X + 1 == fieldLoc.X)
                    west = true;
                if (p.X - 1 == fieldLoc.X)
                    east = true;
            }
        }

        public void Draw(SpriteBatch s, Vector2 offset)
        {
            Vector2 loc = new Vector2(fieldLoc.X * (Card.XTileSize + Card.spaceBetween), fieldLoc.Y * (Card.YTileSize + Card.spaceBetween))+offset;
            float zoom = Card.zoomlevel;
            Vector2 center = loc + new Vector2(zoom * 32, zoom * 32);
            Vector2 origin = new Vector2(trail.Width, trail.Height / 2);

            if (north)
                s.Draw(trail, center, null, Color.White, (float)(Math.PI / 2), origin, zoom, SpriteEffects.None, 0);
            if (east)
                s.Draw(trail, center, null, Color.White, (float)(Math.PI), origin, zoom, SpriteEffects.None, 0);
            if (south)
                s.Draw(trail, center, null, Color.White, -(float)(Math.PI / 2), origin, zoom, SpriteEffects.FlipVertically, 0);
            if (west)
                s.Draw(trail, center, null, Color.White, 0, origin, zoom, SpriteEffects.FlipVertically, 0);
        }
    }
}
