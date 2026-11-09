using System;
using System.Collections.Generic;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using TacticalCardRPG;
using GameManagement.GameObjects;
using TacticalCardRPG.TurnManagement;
using TacticalCardRPG.Cards;
using UI;
using GameManagement;


public class PlayerHighLights : GameObject
{
    Dictionary<Player, int[,]> drawFields = new Dictionary<Player, int[,]>();
    FieldRepresentation field;
    const float mincoloralpha = .8f, maxcoloralpha = 1f, flashduration = 1.4f;
    Texture2D outlines;
    int texturesize;
    public bool showActivePlayer = true;

    public PlayerHighLights(FieldRepresentation f)
        : base("cardhighlights")
    {
        field = f;
        outlines = GameEnvironment.ResourceManager.getResource<Texture2D>("UI/outlines_filled");
        texturesize = outlines.Width / 4;
    }
    public void Update()
    {
        drawFields = new Dictionary<Player, int[,]>();
        foreach (Player p in PlayingMode.players)
        {
            drawFields.Add(p, connections(playercards(field.field, p)));
        }
    }
    public override void Draw(GameTime gameTime, SpriteBatch s)
    {
        Vector2 fieldpos = field.Position - new Vector2(Card.spaceBetween / 2, Card.spaceBetween / 2);
        Vector2 cardsize = new Vector2(Card.spaceBetween + Card.XTileSize, Card.spaceBetween + Card.YTileSize);
        float alpha = mincoloralpha + (maxcoloralpha - mincoloralpha) * (float)Math.Sin(gameTime.TotalGameTime.TotalSeconds * (Math.PI * 2) / flashduration);
        foreach (Player p in drawFields.Keys)
        {
            int[,] drawfield = drawFields[p];
            int x = drawfield.GetLength(0); int y = drawfield.GetLength(1);
            for (int i = 0; i < x; i++)
                for (int j = 0; j < y; j++)
                {
                    if (drawfield[i, j] > 0)
                    {
                        Rectangle place = new Rectangle((int)(fieldpos.X + i * (cardsize.X / 3)), (int)(fieldpos.Y + j * (cardsize.Y / 3)),
                            (int)(cardsize.X / 3), (int)(cardsize.Y / 3));
                        Rectangle source = new Rectangle((drawfield[i, j] % 4) * texturesize, (drawfield[i, j] / 4) * texturesize, texturesize, texturesize);
                        s.Draw(outlines, place, source, p.Color * (p != PlayingMode.ActivePlayer || !showActivePlayer ? (maxcoloralpha + mincoloralpha) / 2 : alpha));
                    }
                }
        }
    }
    public bool[,] playercards(Field f, Player p)
    {
        Card[,] cards = f.cardField;
        int x = cards.GetLength(0), y = cards.GetLength(1);
        bool[,] result = new bool[x, y];
        for(int i = 0;i<x;i++)
            for (int j = 0; j < y; j++)
            {
                if (cards[i, j] != null)
                    result[i, j] = cards[i, j].Owner == p;
            }
        return result;
    }
    public int[,] connections(bool[,] field)
    {
        if (field == null) return null;
        int x = field.GetLength(0);
        int y = field.GetLength(1);
        int[,] result = new int[x * 3, y * 3];
        for (int i = 0; i < x; i++)
            for (int j = 0; j < y; j++)
            {
                if (field[i, j])
                {
                    for (int xpos = 0; xpos < 3; xpos++)
                        for (int ypos = 0; ypos < 3; ypos++)
                        {
                            int value = 0;
                            switch (xpos + (3 * ypos))
                            {
                                case (0): value += 6;
                                    if (get(field, i - 1, j)) value += 8;
                                    if (get(field, i, j - 1)) value += 1;
                                    break;
                                case (1): if (get(field, i, j - 1)) value = 15; else value = 14;
                                    break;
                                case (2): value += 12;
                                    if (get(field, i + 1, j)) value += 2;
                                    if (get(field, i, j - 1)) value += 1;
                                    break;
                                case (3): if (get(field, i - 1, j)) value = 15; else value = 7;
                                    break;
                                case (4): value = 15;
                                    break;
                                case (5): if (get(field, i + 1, j)) value = 15; else value = 13;
                                    break;
                                case (6): value += 3;
                                    if (get(field, i - 1, j)) value += 8;
                                    if (get(field, i, j + 1)) value += 4;
                                    break;
                                case (7): if (get(field, i, j + 1)) value = 15; else value = 11;
                                    break;
                                case (8): value += 9;
                                    if (get(field, i + 1, j)) value += 2;
                                    if (get(field, i, j + 1)) value += 4;
                                    break;
                            }
                            result[(3 * i) + xpos, (3 * j) + ypos] = value;
                        }
                }
            }
        return result;
    }
    static bool get(bool[,] field, int x, int y)
    {
        if (x < 0 || x >= field.GetLength(0) || y < 0 || y >= field.GetLength(1))
            return false;
        return field[x, y];
    }
}
