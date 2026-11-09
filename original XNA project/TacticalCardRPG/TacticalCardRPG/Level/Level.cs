using System;
using System.Text;
using System.Collections.Generic;
using Microsoft.Xna.Framework;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.Cards;
using TacticalCardRPG.TurnManagement;
using CardBluePrints;

namespace TacticalCardRPG.Level
{
    class Level
    {
        CardInLevel[,] cards;
        Player[,] startzones;
        public void StartLevel(Field cardField)
        {
            cardField.cardField = new Card[cards.GetLength(0), cards.GetLength(1)];
            for(int i = 0; i < cards.GetLength(0); i++)
                for (int j = 0; j < cards.GetLength(1); j++)
                {
                    cardField.ForceDrop(cards[i, j].MakeCard(), new Point(i, j));
                }
        }
        public Level(string s)
        {
            string[] data = s.Split('\n');
            string[] dimensions = data[0].Split();
            cards = new CardInLevel[int.Parse(dimensions[0]), int.Parse(dimensions[1])];
        }
        public Level(Field f)
        {
            cards = new CardInLevel[f.xSize, f.ySize];
            for (int i = 0; i < f.xSize; i++)
                for (int j = 0; j < f.ySize; j++)
                    if (f.cardField[i, j] != null)
                        cards[i, j] = new CardInLevel(f.cardField[i, j] as FieldCard);
        }
        public string ToString()
        {
            StringBuilder b = new StringBuilder();
            b.AppendLine(cards.GetLength(0) + " " + cards.GetLength(1));
            for(int i = 0; i < cards.GetLength(0); i++)
                for (int j = 0; j < cards.GetLength(1); j++)
                {
                    if (cards[i, j] == null) b.AppendLine();
                    else b.AppendLine(cards[i, j].ToString());
                }
            return b.ToString();
        }
    }
    class CardInLevel
    {
        int owner; // -1 is unowned, it can be took by the first player to reach it
        string name;
        string[] subcards;
        public CardInLevel(string s)
        {
            string[] data = s.Split();
            owner = int.Parse(data[0]);
            name = data[1];
            if (data.Length > 2)
            {
                subcards = new string[data.Length - 2];
                for (int i = 2; i < data.Length; i++)
                    subcards[i - 2] = data[i];
            }
        }
        public CardInLevel(FieldCard c)
        {
            try
            {
                owner = c.Owner.Id;
            }
            catch { owner = -1; }
            name = c.Name;
            List<string> data = new List<string>();
            foreach (Card x in c.Buildings)
                if (x != null) data.Add(x.Name);
            foreach (Card x in c.Units)
                if (x != null) data.Add(x.Name);
            subcards = data.ToArray();
        }

        public Card MakeCard()
        {
            Player myowner = PlayingMode.players[owner];
            Card thiscard = CardBluePrint.MakeCard(name);
            thiscard.Owner = myowner;
            if(subcards!=null) foreach (string sub in subcards)
                (thiscard as FieldCard).Addcard(CardBluePrint.MakeCard(sub));
            return thiscard;
        }
        public string ToString()
        {
            string s = owner + " " + name;
            foreach (string x in subcards)
                s += " " + x;
            return s;
        }
    }
}

